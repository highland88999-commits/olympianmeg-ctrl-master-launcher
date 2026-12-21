'use client';
import { useState, useEffect, Suspense, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import Script from 'next/script';
import { Canvas } from '@react-three/fiber';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import { createClient } from '@supabase/supabase-js';

import RadialMenu from './components/RadialMenu';
import FloorMenu from './components/FloorMenu';
import TowerDirectory from './components/TowerDirectory';
import Telemetry from './components/Telemetry';
import { MapProvider } from './components/MapContext';
import AphroIcon from '@/components/aphrodite/icons';
import { aphroPanel } from '@/components/aphrodite/ambience';
import CharacterPicker from '@/components/characters/CharacterPicker';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useBackpack, updateBackpack } from '@/lib/backpack/store';
import { equippedWeaponEntry, itemsOfKind, setActiveWeapon } from '@/lib/backpack/backpack';

// APHRODITE light touch (per directive): icon glyphs on the page-level
// buttons + shared panel texture on the two modal panels. Nothing structural.

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder';
const supabase = createClient(supabaseUrl, supabaseKey);

// 🚀 CRASH FIX: Forcing NexusEngine to bypass Server-Side Rendering eliminates the Hydration Black Screen
const NexusEngine = dynamic(() => import("./components/NexusEngine"), { ssr: false });

const ExcaliburScene = dynamic(() => import("./components/ExcaliburScene"), { ssr: false, loading: () => null });
const VortexMirrorScene = dynamic(() => import("./components/VortexMirrorScene"), { ssr: false, loading: () => null });
const OmegaArchScene = dynamic(() => import("./components/OmegaArchScene"), { ssr: false, loading: () => null });
const HermesScene = dynamic(() => import("./components/HermesTerminalScene"), { ssr: false, loading: () => null });
const ApparelScene = dynamic(() => import("./components/ApparelRoomScene"), { ssr: false, loading: () => null }); 
const SwaSabersScene = dynamic(() => import("./components/DeathStarScene"), { ssr: false, loading: () => null }); 
const ColosseumScene = dynamic(() => import("./components/ColosseumScene"), { ssr: false, loading: () => null });

const BillboardScene = dynamic(() => import("./components/BillboardUniverseScene"), { ssr: false, loading: () => null });
const ForestScene = dynamic(() => import("./components/ForestUniverseScene"), { ssr: false, loading: () => null });
const DragonScene = dynamic(() => import("./components/DragonUniverseScene"), { ssr: false, loading: () => null });
const HamunaptraScene = dynamic(() => import("./components/HamunaptraUniverseScene"), { ssr: false, loading: () => null });
const Floor4Game = dynamic(() => import("./components/Floor4"), { ssr: false, loading: () => null });

export default function OmegaTower() {
  // Context-loss guard (fleet rollout 2026-10-15): ONE hook watches all
  // five inline tower Canvases below — freeze on loss, heal on restore,
  // recoverable FEED LOST fallback if a context stays gone.
  const sceneGuard = useSceneContextGuard({ label: 'SKYSCRAPER' });
    const [isMobile, setIsMobile] = useState(true);
    // NO intro (Merlin Dec 20 2026): the old landing gate played an
    // intro video reading JUMANJI under SKYSCRAPER. Gone entirely —
    // no video, no poster, no tap gate; the world loads clean and
    // straight in, controls live from the first frame.
    const hasEntered = true;

    const [currentFloor, setCurrentFloor] = useState(0);
    useEffect(() => { const f = Number(new URLSearchParams(window.location.search).get('floor')); if (f === 99) setCurrentFloor(99); }, []); 
    const [animState, setAnimState] = useState('FREE_ROAM');
    const [controlMode, setControlMode] = useState('LOOK');

    const [portalUrl, setPortalUrl] = useState(null);
    const [isBackpackOpen, setIsBackpackOpen] = useState(false);
    const [isMapOpen, setIsMapOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isFreeRoam, setIsFreeRoam] = useState(false);
    const [isGhostMode, setIsGhostMode] = useState(false);

    const [isDead, setIsDead] = useState(false);
    const [showRespawnPrompt, setShowRespawnPrompt] = useState(false);
    
    const [isExcaliburUnlocked, setIsExcaliburUnlocked] = useState(false);
    const [showExcaliburModal, setShowExcaliburModal] = useState(false);

    const packRecord = useBackpack();
    const [tunnelMode, setTunnelMode] = useState(null);
    const [activePlot, setActivePlot] = useState(null); 
    const [showMilesModal, setShowMilesModal] = useState(false);
    const [inMilesRoom, setInMilesRoom] = useState(false);
    
    const [showRestrictedModal, setShowRestrictedModal] = useState(false);
    const [restrictedPassword, setRestrictedPassword] = useState("");
    
    const [user, setUser] = useState(null);
    const [showAuthModal, setShowAuthModal] = useState(false);

    // WAVE 2: the walker's character pick (CharacterPicker reports
    // the effective pick — surface override > profile character —
    // and NexusEngine embodies it; undefined until the picker does)
    const [walkerPick, setWalkerPick] = useState(undefined);

    // Shared controls (camera+bike round): the fixed joystick feeds
    // joyRef, the JUMP orb sets jumpRef, and NexusEngine reads both.
    const joyRef = useRef({ x: 0, y: 0 });
    const jumpRef = useRef(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const toggleFullscreen = () => {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else document.documentElement.requestFullscreen().catch(() => {});
    };
    useEffect(() => {
        const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', onFs);
        return () => document.removeEventListener('fullscreenchange', onFs);
    }, []);

    // Entry hint (camera+bike round): the hint now lives in the
    // shared ControlsCore (5 s fade, no overlap with the
    // CharacterPicker) — the old page-level pill overlapped it.

    useEffect(() => {
        setIsMobile(/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
    }, []);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => setUser(session?.user || null));
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user || null));
        return () => subscription.unsubscribe();
    }, []);


    const handleRespawn = () => {
        setIsDead(false);
        setShowRespawnPrompt(true);
        setTimeout(() => setShowRespawnPrompt(false), 3000);
    };

    useEffect(() => {
        if (!showRespawnPrompt) return;
        const clearPrompt = () => setShowRespawnPrompt(false);
        window.addEventListener('keydown', clearPrompt);
        window.addEventListener('mousedown', clearPrompt);
        window.addEventListener('touchstart', clearPrompt);
        return () => {
            window.removeEventListener('keydown', clearPrompt);
            window.removeEventListener('mousedown', clearPrompt);
            window.removeEventListener('touchstart', clearPrompt);
        };
    }, [showRespawnPrompt]);

    return (
        <main id="skyscraper-root" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100dvh', backgroundColor: '#000', overflow: 'hidden', touchAction: 'none', fontFamily: 'monospace' }}>
            {/* Scoped reset ported from the original globals.css base layer --
                scoped under #skyscraper-root so nothing leaks into the launcher. */}
            <style>{`#skyscraper-root, #skyscraper-root * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
#skyscraper-root { z-index: 1; -webkit-user-select: none; user-select: none; }`}</style>
            <Script type="module" src="/skyscraper/model-viewer.min.js" strategy="lazyOnload" />
            
            <Telemetry />
            <FloorMenu animState={animState} setAnimState={setAnimState} currentFloor={currentFloor} setCurrentFloor={setCurrentFloor} />
            <TowerDirectory currentFloor={currentFloor} setCurrentFloor={setCurrentFloor} setAnimState={setAnimState} />


            {showRespawnPrompt && (
                <div style={{ position: 'absolute', top: '20%', left: '50%', transform: 'translate(-50%, -50%)', color: '#ff00ff', fontSize: '1.2rem', fontWeight: 'bold', letterSpacing: '4px', textShadow: '0 0 10px #ff00ff', zIndex: 7000, pointerEvents: 'none' }}>
                    DRIVE THROUGH THE PORTAL
                </div>
            )}

            {isDead && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 10000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#000', overflow: 'hidden' }}>
                    <video autoPlay loop muted playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.6, filter: 'contrast(1.2) sepia(1.1)' }}>
                        <source src="/media/skyscraper/8f5xpr.mov" type="video/mp4" />
                    </video>
                    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at center, transparent 20%, rgba(20,0,0,0.8) 100%)', zIndex: 2 }} />
                    <div style={{ position: 'relative', zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                        <h1 style={{ fontSize: 'clamp(2.5rem, 8vw, 5rem)', fontWeight: 900, color: '#ff0055', letterSpacing: '8px', margin: 0, textShadow: '0 0 20px rgba(255,0,85,0.8), 2px 2px 0px #00f0ff, -2px -2px 0px #ff00ff' }}>NEURAL LINK SEVERED</h1>
                        <div style={{ fontSize: 'clamp(0.8rem, 3vw, 1.2rem)', color: '#88a0b5', letterSpacing: '6px', marginTop: '10px', marginBottom: '40px' }}>CRITICAL BIOMETRIC FAILURE</div>
                        <button onClick={handleRespawn} style={{ background: 'rgba(255, 0, 85, 0.1)', border: '2px solid #ff0055', color: '#ff0055', padding: '15px 40px', fontSize: '1.2rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '4px', borderRadius: '8px', cursor: 'pointer', boxShadow: '0 0 20px rgba(255,0,85,0.4)', transition: 'all 0.3s', display: 'inline-flex', alignItems: 'center', gap: 10 }}><AphroIcon name="bolt" size={18} /> RE-ESTABLISH LINK</button>
                    </div>
                </div>
            )}

            {/* Floating joystick gone (camera+bike round): the
                shared ControlsCore owns the fixed stick now. */}

            {isBackpackOpen && (
                <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 'min(92vw, 560px)', height: 'min(78dvh, 640px)', backdropFilter: 'blur(10px)', zIndex: 6000, borderRadius: '12px', border: '2px solid #00f0ff', boxShadow: '0 0 50px rgba(0,240,255,0.2)', display: 'flex', flexDirection: 'column', padding: '20px', ...aphroPanel({ backgroundColor: 'rgba(8,3,10,0.95)' }) }}>
                    <div style={{ paddingBottom: '15px', borderBottom: '1px solid #00f0ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h2 style={{ color: '#00f0ff', margin: 0, fontSize: '20px', letterSpacing: '4px', textShadow: '1px 1px 0 #000, -1px -1px 0 #000', display: 'flex', alignItems: 'center', gap: 10 }}><AphroIcon name="backpack" size={22} /> NEURAL BACKPACK</h2>
                        <OrbButton fn="close" accent="#ff00ff" size={56} ariaLabel="Close backpack" onClick={() => setIsBackpackOpen(false)}><OrbLabel>CLOSE</OrbLabel></OrbButton>
                    </div>
                    <div style={{ overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
                        {!user && <div style={{ color: '#88a0b5', fontSize: 12, marginBottom: 12 }}>Signed out — this is your device pack. Sign in and it follows your account.</div>}
                        {(() => {
                            const weapons = itemsOfKind(packRecord, 'weapon');
                            const equipped = equippedWeaponEntry(packRecord);
                            const others = (packRecord.items || []).filter((e) => e.kind !== 'weapon');
                            if (!weapons.length && !others.length) return <div style={{ textAlign: 'center', color: '#88a0b5', padding: '40px 0', fontWeight: 'bold', letterSpacing: '2px' }}>BACKPACK EMPTY — earn gear in the realms and it lands here.</div>;
                            return (<>
                                {weapons.map((item) => {
                                    const isEq = equipped && equipped.uid === item.uid;
                                    return (
                                    <div key={item.uid} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(0,0,0,0.6)', border: `1px solid ${isEq ? '#39ff14' : 'rgba(0,240,255,0.3)'}`, borderRadius: '10px', padding: '12px', marginBottom: 10 }}>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ color: '#00f0ff', fontWeight: 'bold', fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</div>
                                            <div style={{ color: '#88a0b5', fontSize: '0.75rem' }}>{isEq ? 'EQUIPPED' : 'Weapon'} · QTY {item.qty}</div>
                                        </div>
                                        <OrbButton fn="equip" accent={isEq ? '#39ff14' : '#00f0ff'} size={56} active={!!isEq}
                                            ariaLabel={isEq ? `Unequip ${item.name}` : `Equip ${item.name}`}
                                            onClick={() => updateBackpack((rec) => setActiveWeapon(rec, isEq ? null : item.uid, 'skyscraper'))}>
                                            <OrbLabel>{isEq ? 'OFF' : 'EQUIP'}</OrbLabel>
                                        </OrbButton>
                                    </div>);
                                })}
                                {others.map((item) => (
                                    <div key={item.uid} style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(0,240,255,0.18)', borderRadius: '10px', padding: '12px', marginBottom: 8, color: '#cfe8ff', fontSize: '0.85rem' }}>
                                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span><span>×{item.qty}</span>
                                    </div>
                                ))}
                            </>);
                        })()}
                    </div>
                </div>
            )}

            {!user && hasEntered && (
                <div style={{ position: 'absolute', top: '84px', right: '14px', zIndex: 8000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <button aria-label="System login" onClick={() => setShowAuthModal(true)} style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(0, 255, 255, 0.15)', border: '2px solid #00ffff', color: '#00ffff', cursor: 'pointer', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><AphroIcon name="user" size={20} /></button>
                    <span style={{ color: '#00ffff', fontSize: 9, fontWeight: 'bold', letterSpacing: '1px', textShadow: '1px 1px 0 #000' }}>LOGIN</span>
                </div>
            )}

            {/* WAVE 2: walk as your character — the pick defaults to
                your profile character, then to Neo, the world's
                main character; the wireframe capsule is the native
                body when a model fails to load */}
            {hasEntered && (
                <CharacterPicker
                    surface="skyscraper"
                    accent="#00f0ff"
                    variant="orb"
                    onPick={setWalkerPick}
                    style={{ top: '70px', left: '14px', zIndex: 8000 }}
                />
            )}
            
            {isGhostMode && (
                <div style={{ position: 'absolute', top: '156px', left: '14px', zIndex: 8000 }}>
                    <OrbButton fn="ghost" accent="#ff0044" size={56} active ariaLabel="Exit ghost protocol" onClick={() => setIsGhostMode(false)}>
                        <OrbLabel>GHOST</OrbLabel>
                    </OrbButton>
                </div>
            )}

            {/* Page hint pill gone (camera+bike round): the
                ControlsCore hint carries it now. */}

            {/* Shared Universal Controls Core (camera+bike round):
                fixed joystick bottom-left, JUMP orb, fullscreen orb
                top-right, hint that fades after 5 s. The driving
                orbs (DISMOUNT + GRID/FREE) ride as children,
                bottom-centre at 150 px — clear of the fixed stick
                (its top edge sits at bottom 138). */}
            {tunnelMode && (
                <div role="status" style={{ position: 'absolute', top: '54px', left: '50%', transform: 'translateX(-50%)', zIndex: 8000, background: 'rgba(0,0,0,0.72)', border: '1px solid #00f0ff', borderRadius: 999, padding: '7px 16px', color: '#00f0ff', fontSize: 12, fontWeight: 'bold', letterSpacing: '2px', pointerEvents: 'none', whiteSpace: 'nowrap' }}>
                    TUNNEL · {tunnelMode === 'inside' ? 'INSIDE' : 'OUTSIDE'}
                </div>
            )}
            {isSettingsOpen && (
                <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 'min(92vw,420px)', zIndex: 6000, border: '2px solid #00f0ff', borderRadius: 12, padding: 20, ...aphroPanel({ backgroundColor: 'rgba(8,3,10,0.96)' }) }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <h2 style={{ color: '#00f0ff', margin: 0, fontSize: 18, letterSpacing: '3px' }}>SETTINGS</h2>
                        <OrbButton fn="close" accent="#ff00ff" size={56} ariaLabel="Close settings" onClick={() => setIsSettingsOpen(false)}><OrbLabel>CLOSE</OrbLabel></OrbButton>
                    </div>
                    <div style={{ display: 'flex', gap: 18, justifyContent: 'center', flexWrap: 'wrap' }}>
                        <OrbButton fn="orbit" accent={isFreeRoam ? '#39ff14' : '#00ffff'} size={64} active={isFreeRoam} ariaLabel="Toggle grid lock or free roam" onClick={() => setIsFreeRoam(!isFreeRoam)}><OrbLabel>{isFreeRoam ? 'FREE' : 'GRID'}</OrbLabel></OrbButton>
                        <OrbButton fn="ghost" accent="#ff0044" size={64} active={isGhostMode} ariaLabel="Toggle ghost protocol" onClick={() => setIsGhostMode(!isGhostMode)}><OrbLabel>GHOST</OrbLabel></OrbButton>
                        <OrbButton fn="quality" accent="#ffd700" size={64} active={!isMobile} ariaLabel="Toggle graphics quality" onClick={() => setIsMobile(!isMobile)}><OrbLabel>{isMobile ? 'LITE' : 'FULL'}</OrbLabel></OrbButton>
                    </div>
                    <p style={{ color: '#88a0b5', fontSize: 12, textAlign: 'center', marginTop: 16 }}>GRID locks the lightcycle to the city grid. GHOST drops you to the underworld. LITE/FULL is graphics quality.</p>
                </div>
            )}
            {hasEntered && (
                <ControlsCore
                    world="skyscraper"
                    accent="#00f0ff"
                    onMove={(x, y) => { joyRef.current = { x, y }; }}
                    onJump={animState === 'DRIVING' ? undefined : () => { jumpRef.current = true; }}
                    onOpenBackpack={() => setIsBackpackOpen(true)}
                    columnBottom={96}
                    hint="Drag to look • Ride the lightcycle"
                    fullscreen={isFullscreen}
                    onToggleFullscreen={toggleFullscreen}
                >
                    {animState === 'DRIVING' && (
                        <div style={{ position: 'absolute', bottom: '168px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '20px', pointerEvents: 'auto' }}>
                            <OrbButton fn="dismount" accent="#ff0044" size={56} ariaLabel="Dismount the lightcycle" onClick={() => setAnimState('FREE_ROAM')}>
                                <OrbLabel>OFF</OrbLabel>
                            </OrbButton>
                            <OrbButton fn="orbit" accent={isFreeRoam ? '#00ff00' : '#00ffff'} size={56} active={isFreeRoam} ariaLabel={isFreeRoam ? 'Free roam on — tap to lock to the grid' : 'Grid lock on — tap for free roam'} onClick={() => setIsFreeRoam(!isFreeRoam)}>
                                <OrbLabel>{isFreeRoam ? 'FREE' : 'GRID'}</OrbLabel>
                            </OrbButton>
                        </div>
                    )}
                </ControlsCore>
            )}

            {showRestrictedModal && (
                <div style={{ position: 'absolute', inset: 0, zIndex: 7002, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', padding: '16px' }}>
                    <div style={{ maxWidth: '400px', width: '100%', border: '2px solid #ff0000', padding: '32px', boxShadow: '0 0 40px rgba(255, 0, 0, 0.4)', position: 'relative', ...aphroPanel({ backgroundColor: 'rgba(10,2,4,0.97)' }) }}>
                        <button onClick={() => setShowRestrictedModal(false)} style={{ position: 'absolute', top: '16px', right: '16px', color: '#ff0000', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>[X]</button>
                        <h1 style={{ fontSize: '20px', textAlign: 'center', letterSpacing: '4px', color: '#ff0000', textShadow: '0 0 15px #ff0000', marginBottom: '24px' }}>RESTRICTED SECTOR</h1>
                        <form onSubmit={(e) => { e.preventDefault(); if(restrictedPassword === "Redirection#94"){ setIsGhostMode(true); setShowRestrictedModal(false); } }} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <input type="password" value={restrictedPassword} onChange={(e) => setRestrictedPassword(e.target.value)} required style={{ width: '100%', background: 'transparent', border: '1px solid #ff0000', color: 'white', padding: '12px', outline: 'none' }} />
                            <button type="submit" style={{ background: 'rgba(255, 0, 0, 0.2)', border: '1px solid #ff0000', color: '#ff0000', padding: '12px', letterSpacing: '4px', fontWeight: 'bold', cursor: 'pointer' }}>SUBMIT</button>
                        </form>
                    </div>
                </div>
            )}

            {activePlot === 'BILLBOARDS' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 7001, background: 'rgba(0,229,255,0.2)', border: '1px solid #00e5ff', color: '#00e5ff', padding: '10px 20px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> RETURN TO CITY</button>
                    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 100], fov: 60 }} onCreated={sceneGuard.onCreated}>
                        <Suspense fallback={null}><BillboardScene /></Suspense>
                    </Canvas>
                </div>
            )}

            {activePlot === 'FOREST' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 7001, background: 'rgba(57,255,20,0.2)', border: '1px solid #39ff14', color: '#39ff14', padding: '10px 20px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> RETURN TO CITY</button>
                    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 20, 80], fov: 60 }} onCreated={sceneGuard.onCreated}>
                        <Suspense fallback={null}><ForestScene /></Suspense>
                    </Canvas>
                </div>
            )}

            {activePlot === 'DRAGON' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 7001, background: 'rgba(0,255,255,0.2)', border: '1px solid #00ffff', color: '#00ffff', padding: '10px 20px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> FLEE THE DRAGON</button>
                    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1500, 3500], fov: 60, near: 0.1, far: 15000 }} onCreated={sceneGuard.onCreated}>
                        <Suspense fallback={null}><DragonScene /></Suspense>
                    </Canvas>
                </div>
            )}

            {activePlot === 'HAMUNAPTRA' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 7001, background: 'rgba(212,175,55,0.2)', border: '1px solid #d4af37', color: '#d4af37', padding: '10px 20px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> ESCAPE THE SANDS</button>
                    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 50, 1000], fov: 60, near: 1, far: 20000 }} onCreated={sceneGuard.onCreated}>
                        <Suspense fallback={null}><HamunaptraScene /></Suspense>
                    </Canvas>
                </div>
            )}

            {activePlot === 'COLOSSEUM' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 7001, background: 'rgba(0,255,255,0.2)', border: '1px solid #00ffff', color: '#00ffff', padding: '10px 20px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> RETURN TO CITY</button>
                    <ColosseumScene onOpenFullscreen={() => setPortalUrl("https://colossus-xi.vercel.app")} />
                </div>
            )}

            {activePlot === 'APPAREL' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 7001, background: 'rgba(255,215,0,0.2)', border: '1px solid #FFD700', color: '#FFD700', padding: '10px 20px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> RETURN TO CITY</button>
                    <ApparelScene onOpenFullscreen={() => setPortalUrl("https://olympus-lac.vercel.app")} />
                </div>
            )}

            {activePlot === 'SWA_SABERS' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 7001, background: 'rgba(255,0,0,0.2)', border: '1px solid #ff0000', color: '#ff0000', padding: '10px 20px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> RETURN TO CITY</button>
                    <SwaSabersScene onOpenFullscreen={() => setPortalUrl("https://swasabers.com?sca_ref=12183767.7E1Om8BE4jRk")} />
                </div>
            )}

            {activePlot === 'EXCALIBUR' && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 7000, background: '#010103' }}>
                    <button onClick={() => setActivePlot(null)} style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 7001, background: 'rgba(0,255,255,0.2)', border: '1px solid #00ffff', color: '#00ffff', padding: '10px 20px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="door-exit" size={16} /> RETURN TO CITY</button>
                    <ExcaliburScene onObjectClick={() => { if (!isExcaliburUnlocked) setShowExcaliburModal(true); }} isUnlocked={isExcaliburUnlocked} />
                </div>
            )}

{currentFloor === 4 && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 6500, background: '#000' }}>
                    <Floor4Game />
                    <div style={{ position: 'absolute', bottom: '168px', left: '50%', transform: 'translateX(-50%)', zIndex: 6501 }}>
                        <OrbButton fn="door-exit" accent="#00ffcc" size={64} ariaLabel="Leave Floor 4, back to Floor 1 elevator" onClick={() => { setCurrentFloor(1); setAnimState('FREE_ROAM'); }}>
                            <OrbLabel>EXIT</OrbLabel>
                        </OrbButton>
                    </div>
                </div>
            )}

            {portalUrl && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: '#000', zIndex: 9999, display: 'flex', flexDirection: 'column' }}>
                    <div style={{ padding: '10px 20px', background: '#050505', borderBottom: '2px solid #d4af37', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ color: '#d4af37', letterSpacing: '4px', fontWeight: 'bold', fontSize: '12px' }}>SECURE UPLINK ESTABLISHED</span>
                        <button onClick={() => setPortalUrl(null)} style={{ background: 'rgba(255,0,0,0.2)', color: '#ff0044', border: '1px solid #ff0044', padding: '8px 16px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', letterSpacing: '2px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: 8 }}><AphroIcon name="x" size={14} /> CLOSE CONNECTION</button>
                    </div>
                    <iframe src={portalUrl} style={{ flex: 1, width: '100%', border: 'none' }} />
                </div>
            )}

            {hasEntered && <RadialMenu openPortalOverlay={setPortalUrl} openBackpack={setIsBackpackOpen} toggleMap={() => setIsMapOpen(!isMapOpen)} openSettings={setIsSettingsOpen} />}

            <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
                {/* 🚀 Changed near plane to 0.1 to prevent logarithmicDepthBuffer crashing on mobile GPUs */}
                <Canvas dpr={[1, 1.25]} camera={{ position: [0, -476.4, 155], fov: isMobile ? 85 : 75, near: 0.1, far: 15000 }} gl={{ antialias: !isMobile, alpha: true, powerPreference: "high-performance", logarithmicDepthBuffer: true }} onCreated={sceneGuard.onCreated}>
                    <MapProvider>
                        <Suspense fallback={null}>
                            <NexusEngine 
                                currentFloor={currentFloor} setCurrentFloor={setCurrentFloor} 
                                animState={animState} setAnimState={setAnimState} 
                                controlMode={controlMode} isMobile={isMobile} 
                                hasEntered={hasEntered} 
                                isMapOpen={isMapOpen} setIsMapOpen={setIsMapOpen}
                                isFreeRoam={isFreeRoam} isGhostMode={isGhostMode}
                                isDead={isDead}
                                setActivePlot={setActivePlot}
                                inMilesRoom={inMilesRoom} setInMilesRoom={setInMilesRoom}
                                setShowMilesModal={setShowMilesModal}
                                setShowRestrictedModal={setShowRestrictedModal}
                                supabase={supabase} user={user}
                                walkerCharacterId={walkerPick}
                                joyRef={joyRef} jumpRef={jumpRef} onTunnelMode={setTunnelMode}
                            />
                        </Suspense>
                    </MapProvider>
                </Canvas>
            </div>
        </main>
    );
}
