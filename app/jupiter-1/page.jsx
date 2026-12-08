// app/jupiter-1/page.jsx
// JUPITER 1 — helium mining in the gas giant's atmosphere
// (Merlin, Dec 8, 2026). Full /jupiter-1 route: an atmosphere
// scene you fly through — Jupiter has no solid surface, so
// helium is skimmed from the air at the 12 named approach
// plots (Great Red Spot, Europa, Ganymede and Io approaches).
// The mining loop mirrors Mars 2 exactly: build mode, claim,
// live tick every 5 s, offline 1/8th credit on mount, server
// claims merged on mount, claims saved throttled + on hide /
// unload, crew auto-collect, helium banked into the backpack.
// No rover, no spaceship, no storms here — Jupiter 2 is the
// storms world. The leave-hub gate (a built ship + 500 helium)
// reads live from the fleet and the backpack.

'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  JUPITER1_PLOTS, JUPITER1_AREAS, loadBuildState, saveBuildState,
  buildHeliumMine, buildCrewDeck, buildDepot, upgradeBuilding, recruitCrew, assignCrew,
  tickBuildings, collectBuilding, collectAllBuildings, autoCollect,
  depotStorageBonus, mergeServerMineClaims, mineClaimsForSave,
} from '@/lib/jupiter1/build-mode';
import { fetchMyHeliumClaims, saveMyHeliumClaims } from '@/lib/jupiter1/mines-client';
import { canLeaveHub } from '@/lib/ships/helium';
import { loadFleet, ownsAnyShip } from '@/lib/ships/fleet';
import { useBackpack, updateBackpack } from '@/lib/backpack/store';
import { addItem, removeItem, countItem } from '@/lib/backpack/backpack';
import { materialById, materialItemFor, MARS_MINE_MATERIAL_IDS } from '@/lib/economy/materials';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import Jupiter1BuildPanel from '@/components/jupiter1/Jupiter1BuildPanel';
import { texturePath } from '@/lib/textures/catalog';
import { jupiter1MenuSurface } from '@/lib/jupiter1/wraps';

// The R3F scene loads client-side only (WebGL).
const Jupiter1Scene = dynamic(() => import('@/components/jupiter1/Jupiter1Scene'), {
  ssr: false,
  loading: () => (
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f4f8ff', letterSpacing: 3, fontSize: 12 }}>
      ENTERING THE ATMOSPHERE…
    </div>
  ),
});

const ACCENT = '#f4f8ff';

export default function Jupiter1Page() {
  const router = useRouter();
  const backpackRecord = useBackpack();
  const plots = useMemo(() => JUPITER1_PLOTS, []);
  const areas = useMemo(() => JUPITER1_AREAS, []);
  // loadBuildState credits the offline absence at 1/8th live
  // speed, capped at each rig's current tier cap, and restarts
  // every rig's clock now — the same span can never pay twice.
  const [buildState, setBuildState] = useState(() => loadBuildState(JUPITER1_PLOTS));
  const buildStateRef = useRef(buildState);
  useEffect(() => { buildStateRef.current = buildState; }, [buildState]);
  const [buildMode, setBuildMode] = useState(false);
  const [selectedPlotId, setSelectedPlotId] = useState(null);
  const [buildNotice, setBuildNotice] = useState('');
  const [buildPanelCollapsed, setBuildPanelCollapsed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [hasShip, setHasShip] = useState(false);

  // The fleet (built ships) is device-local: read it on mount
  // for the leave-hub gate display.
  useEffect(() => {
    try { setHasShip(ownsAnyShip(loadFleet())); } catch { /* no fleet yet */ }
  }, []);

  const wallet = useMemo(() => {
    const w = {};
    for (const id of [...MARS_MINE_MATERIAL_IDS, 'helium']) w[id] = countItem(backpackRecord, id);
    return w;
  }, [backpackRecord]);

  const gate = canLeaveHub({ hasShip, helium: wallet.helium || 0 });
  // Menu graphics are DOM backgrounds (texturePath, not the 3D
  // load); a missing graphic falls back to the plain translucent bar.
  const infobarBg = texturePath(jupiter1MenuSurface('infobar'));
  const toastBg = texturePath(jupiter1MenuSurface('toast'));
  const chipBg = texturePath(jupiter1MenuSurface('chip'));
  const depotBonus = depotStorageBonus(buildState);
  const depotBonusRef = useRef(depotBonus);
  useEffect(() => { depotBonusRef.current = depotBonus; }, [depotBonus]);

  // Server claims (offline mining, cross-device): on mount,
  // fetch the claims saved from any device and merge them into
  // the local state — a rig claimed on another device restores
  // here, and the newest last-seen wins, so the same absence
  // never pays twice. Signed out, or the table not run yet
  // (503): nothing changes — the device-local copy, already
  // credited at load, stands on its own.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { supabase } = await import('@/lib/supabase');
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token || null;
        if (!token) return;
        const serverClaims = await fetchMyHeliumClaims(token);
        if (cancelled || !serverClaims || serverClaims.length === 0) return;
        setBuildState((prev) => {
          const next = mergeServerMineClaims(prev, serverClaims, plots);
          saveBuildState(next);
          return next;
        });
      } catch { /* server claims unavailable — local copy stands */ }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save claims: at most once a minute while open, plus
  // whenever the page hides or unloads (keepalive, so the
  // request outlives the page). The 5 s live tick does NOT hit
  // the server. Silent when signed out or the table has not run
  // yet — the device-local copy is the fallback, and the next
  // save cycle retries.
  const lastSaveRef = useRef(0);
  useEffect(() => {
    async function pushClaims(keepalive) {
      try {
        const { supabase } = await import('@/lib/supabase');
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token || null;
        if (!token) return;
        const claims = mineClaimsForSave(buildStateRef.current);
        if (claims.length === 0) return;
        await saveMyHeliumClaims(token, claims, keepalive);
      } catch { /* silent — the next save cycle retries */ }
    }
    const id = setInterval(() => {
      const now = Date.now();
      if (now - lastSaveRef.current < 60000) return;
      lastSaveRef.current = now;
      pushClaims(false);
    }, 15000);
    function onHide() {
      if (document.visibilityState === 'hidden') {
        lastSaveRef.current = Date.now();
        pushClaims(true);
      }
    }
    function onUnload() { pushClaims(true); }
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onUnload);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rigs accrue live while the page is open — the tick runs
  // here, every 5 s. The OFFLINE credit runs at load instead
  // (loadBuildState credits the absence at 1/8th, capped at the
  // tier cap), never here.
  useEffect(() => {
    const id = setInterval(() => {
      setBuildState((prev) => {
        const next = tickBuildings(prev, Date.now(), depotBonusRef.current);
        saveBuildState(next);
        return next;
      });
    }, 5000);
    return () => clearInterval(id);
  }, []);

  // Crew auto-collect: whenever the build state changes, rigs
  // with crew assigned sweep their stored helium into the
  // backpack — after every live tick, and on load (whatever was
  // stored when the page closed, plus the away-accrual). Rigs
  // with no crew are left alone. The sweep is silent: the wallet
  // rising is the signal — except on reopen, when the notice
  // says once what the crew brought in.
  const autoCollectMountDoneRef = useRef(false);
  useEffect(() => {
    const isMount = !autoCollectMountDoneRef.current;
    autoCollectMountDoneRef.current = true;
    const swept = autoCollect(buildState, plots);
    if (swept.yields.length === 0) return;
    bankYields(swept.yields, 'jupiter-1-mine');
    setBuildState(swept.state);
    saveBuildState(swept.state);
    if (isMount) {
      setBuildNotice(`Your crew collected ${swept.yields.map((y) => `${y.qty} ${(materialById(y.id) || {}).name || y.id}`).join(' + ')} into the backpack.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildState, plots]);

  function handleSelectPlot(plotId) {
    setSelectedPlotId(plotId);
    if (plotId) setBuildPanelCollapsed(false);
  }

  // Apply an engine result's wallet spend to the backpack: the
  // engine spends from the plain wallet, the pack is the truth.
  function spendWalletDiff(oldWallet, newWallet) {
    if (!newWallet) return;
    updateBackpack((rec) => {
      let next = rec;
      for (const id of Object.keys(newWallet)) {
        const diff = (oldWallet[id] || 0) - (newWallet[id] || 0);
        if (diff > 0) next = removeItem(next, id, diff);
      }
      return next;
    });
  }

  // Bank engine yields into the backpack: the same shape every
  // other material uses (materialItemFor, source says where it
  // came from) — so a Jupiter-mined unit lands in the same pack
  // list as the rest of the ecosystem.
  function bankYields(yields, source) {
    if (!yields || yields.length === 0) return;
    updateBackpack((rec) => {
      let next = rec;
      for (const y of yields) {
        const item = materialItemFor(y.id, y.qty, source);
        if (item) next = addItem(next, item);
      }
      return next;
    });
  }

  function handleBuildMine(plotId) {
    const res = buildHeliumMine(buildState, plots, plotId, wallet, Date.now());
    if (!res.ok) { setBuildNotice(res.reason); return; }
    spendWalletDiff(wallet, res.wallet);
    setBuildState(res.state);
    saveBuildState(res.state);
    setBuildNotice('Helium rig staked — it skims the atmosphere now. Collect when it fills.');
  }

  function handleBuildCrewDeck(plotId) {
    const res = buildCrewDeck(buildState, plots, plotId, wallet, Date.now());
    if (!res.ok) { setBuildNotice(res.reason); return; }
    spendWalletDiff(wallet, res.wallet);
    setBuildState(res.state);
    saveBuildState(res.state);
    setBuildNotice('Crew deck up — crew can be recruited here now.');
  }

  function handleBuildDepot(plotId) {
    const res = buildDepot(buildState, plots, plotId, wallet, Date.now());
    if (!res.ok) { setBuildNotice(res.reason); return; }
    spendWalletDiff(wallet, res.wallet);
    setBuildState(res.state);
    saveBuildState(res.state);
    setBuildNotice('Depot up — every rig now holds more helium before it must be collected.');
  }

  function handleUpgrade(buildingId) {
    const res = upgradeBuilding(buildState, buildingId, wallet, Date.now());
    if (!res.ok) { setBuildNotice(res.reason); return; }
    spendWalletDiff(wallet, res.wallet);
    setBuildState(res.state);
    saveBuildState(res.state);
    setBuildNotice('Upgraded — bigger, better output.');
  }

  function handleCollect(buildingId) {
    const res = collectBuilding(buildState, buildingId);
    if (!res.ok) { setBuildNotice(res.reason); return; }
    const yields = (res.yields || []).filter((y) => y.qty > 0);
    if (yields.length > 0) {
      bankYields(yields, 'jupiter-1-mine');
      setBuildNotice(`Collected ${yields.map((y) => `${y.qty} ${(materialById(y.id) || {}).name || y.id}`).join(' + ')} into the backpack.`);
    } else {
      setBuildNotice('Nothing to collect yet — give the rig time to work.');
    }
    setBuildState(res.state);
    saveBuildState(res.state);
  }

  function handleCollectAll() {
    const res = collectAllBuildings(buildState);
    if (!res.ok) { setBuildNotice(res.reason); return; }
    bankYields(res.yields, 'jupiter-1-mine');
    setBuildState(res.state);
    saveBuildState(res.state);
    setBuildNotice(`Collected all — ${res.yields.map((y) => `${y.qty} ${(materialById(y.id) || {}).name || y.id}`).join(' + ')} into the backpack.`);
  }

  function handleRecruit() {
    const res = recruitCrew(buildState, wallet);
    if (!res.ok) { setBuildNotice(res.reason); return; }
    spendWalletDiff(wallet, res.wallet);
    setBuildState(res.state);
    saveBuildState(res.state);
    setBuildNotice('Crew recruited — assign them to a rig to raise its output.');
  }

  function handleAssignCrew(buildingId, delta) {
    const res = assignCrew(buildState, buildingId, delta);
    if (!res.ok) { setBuildNotice(res.reason); return; }
    setBuildState(res.state);
    saveBuildState(res.state);
    setBuildNotice(delta > 0 ? 'Crew on the rig — output up.' : 'Crew pulled off the rig.');
  }

  function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen();
        setFullscreen(false);
      } else if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen();
        setFullscreen(true);
      }
    } catch { /* fullscreen unavailable — the page still works */ }
  }

  const rigCount = (buildState.buildings || []).filter((b) => b.kind === 'mine').length;

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0b1020', color: '#f4f8ff', overflow: 'hidden' }}>
      <Jupiter1Scene
        plots={plots}
        areas={areas}
        buildings={buildState.buildings || []}
        buildMode={buildMode}
        selectedPlotId={selectedPlotId}
        onSelectPlot={handleSelectPlot}
      />

      {/* Title + leave-hub gate, top-left. */}
      <div style={{ position: 'absolute', top: 12, left: 140, zIndex: 6, pointerEvents: 'none', lineHeight: 1.5, backgroundImage: infobarBg ? `url(${infobarBg})` : undefined, backgroundSize: 'cover', borderRadius: 10 }}>
        <div style={{ fontSize: 15, letterSpacing: 3, fontWeight: 800 }}>🪐 JUPITER 1</div>
        <div style={{ fontSize: 12, color: '#b9c4d6' }}>
          Skim helium from the atmosphere — no solid ground, just clouds and storms.
        </div>
        <div style={{ fontSize: 12, color: gate.ok ? '#9dffb0' : '#ffd9a0' }}>
          Leave-hub gate: ship built {gate.hasShip ? 'yes' : 'no'} · helium {gate.helium}/{gate.needed} · {gate.ok ? 'gate OPEN' : 'gate locked'}
        </div>
      </div>

      {/* Fullscreen orb, top-right (orb law). */}
      <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 7 }}>
        <OrbButton accent={ACCENT} size={56} active={fullscreen} onClick={toggleFullscreen} ariaLabel={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⛶</span>
          <OrbLabel>FULL</OrbLabel>
        </OrbButton>
      </div>

      {/* Build-mode orb + hub link, bottom-right. */}
      <div style={{ position: 'absolute', right: 12, bottom: 96, zIndex: 7, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
        {/* Cross-link orbs (Merlin, Dec 8, 2026): MARS 2 goes to Mars 2, PORT goes to the hub landing facing the Venus Port (and the owned docked ships). Separate controls — the BUILD and HUB orbs below are unchanged. */}
        <OrbButton accent="#e07840" size={64} onClick={() => router.push('/mars-2')} ariaLabel="Go to Mars 2">
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>♂</span>
          <OrbLabel>MARS 2</OrbLabel>
        </OrbButton>
        <OrbButton accent="#e8c88a" size={64} onClick={() => router.push('/?to=venus-port')} ariaLabel="Go to the Venus Port">
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⚓</span>
          <OrbLabel>PORT</OrbLabel>
        </OrbButton>
        <OrbButton accent={ACCENT} size={64} active={buildMode} onClick={() => { setBuildMode((b) => !b); setSelectedPlotId(null); setBuildPanelCollapsed(false); }} aria-pressed={buildMode} ariaLabel={buildMode ? 'Exit build mode' : 'Enter build mode'}>
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⬢</span>
          <OrbLabel>BUILD</OrbLabel>
        </OrbButton>
        <OrbButton accent={ACCENT} size={64} onClick={() => router.push('/')} ariaLabel="Back to the hub">
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⌂</span>
          <OrbLabel>HUB</OrbLabel>
        </OrbButton>
      </div>

      {/* Plain-English notice line, bottom-centre. */}
      {buildNotice && (
        <div
          role="status"
          style={{
            position: 'absolute', left: '50%', bottom: 16, transform: 'translateX(-50%)', zIndex: 6,
            maxWidth: 'min(560px, 86vw)', textAlign: 'center',
            background: 'rgba(5,8,20,0.75)', backgroundImage: toastBg ? `url(${toastBg})` : undefined, backgroundSize: 'cover', border: '1px solid rgba(244,248,255,0.35)',
            borderRadius: 999, padding: '8px 16px', fontSize: 12, lineHeight: 1.5, color: '#f4f8ff',
          }}
        >
          {buildNotice}
        </div>
      )}

      {/* Rig count chip when build mode is off. */}
      {!buildMode && rigCount > 0 && (
        <div style={{ position: 'absolute', left: 12, bottom: 140, zIndex: 6, fontSize: 12, color: '#b9c4d6', background: 'rgba(5,8,20,0.6)', backgroundImage: chipBg ? `url(${chipBg})` : undefined, backgroundSize: 'cover', border: '1px solid rgba(244,248,255,0.25)', borderRadius: 999, padding: '6px 12px' }}>
          🎈 {rigCount} rig{rigCount === 1 ? '' : 's'} skimming · helium {wallet.helium || 0}
        </div>
      )}

      {buildMode && (
        <Jupiter1BuildPanel
          plots={plots}
          areas={areas}
          state={buildState}
          wallet={wallet}
          selectedPlotId={selectedPlotId}
          onSelectPlot={handleSelectPlot}
          onBuildMine={handleBuildMine}
          onBuildCrewDeck={handleBuildCrewDeck}
          onBuildDepot={handleBuildDepot}
          onUpgrade={handleUpgrade}
          onCollect={handleCollect}
          onRecruit={handleRecruit}
          onAssignCrew={handleAssignCrew}
          onClose={() => { setBuildMode(false); setSelectedPlotId(null); }}
          onCollapse={() => setBuildPanelCollapsed(true)}
          notice={buildNotice}
          collapsed={buildPanelCollapsed}
          onExpand={() => setBuildPanelCollapsed(false)}
          onCollectAll={handleCollectAll}
          depotBonus={depotBonus}
        />
      )}
    </div>
  );
}
