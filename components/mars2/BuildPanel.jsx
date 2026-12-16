// components/mars2/BuildPanel.jsx
// MARS 2 — BUILD MODE panel (Merlin, Nov 17, 2026).
//
// The DOM side of build mode: what the user taps after tapping a
// plot. Shows the shared materials wallet (the same backpack
// materials the rest of the ecosystem collects), the selected
// plot and what can go on it, every building with its tier,
// accrued output and crew, and the recruit control. All actions
// arrive as callbacks from the page — this panel decides nothing,
// it only shows. Circle orbs for actions (orb law); the panel
// itself is a sheet, not a button.

'use client';
import { useState } from 'react';
import { MINE_CREW_SLOTS, BARRACKS_CREW_CAPACITY, DEPOT_STORAGE_BONUS, buildCost, upgradeCost, CREW_RECRUIT_COST, EXTRA_MINE_COST, barracksCapacity, crewIdle, mineOutputPerMin, depotStorageBonus, mineCapacity, mineFullness, isBoosted, BOOST_COST, BOOST_DURATION_MS, richVeinFor, TRADE_RATE_IN, TRADE_RATE_OUT } from '@/lib/mars2/build-mode';
import { materialById } from '@/lib/economy/materials';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { texturePath } from '@/lib/textures/catalog';
import { mars2MenuSurface } from '@/lib/mars2/wraps';
import { MARS2_COMPASS_TOP_OFFSET_PX } from './Mars2Compass';

const ACCENT = '#e07840';

function costText(costs) {
  if (!costs || costs.length === 0) return 'FREE — stake a claim';
  return costs.map((c) => {
    const m = materialById(c.id);
    return `${c.qty} ${m ? m.name : c.id}`;
  }).join(' + ');
}

function walletText(wallet, id) {
  const m = materialById(id);
  return `${m ? m.icon : ''} ${m ? m.name : id}: ${wallet[id] || 0}`;
}

export default function BuildPanel({
  plots, areas, state, wallet, selectedPlotId,
  onSelectPlot, onBuildMine, onBuildBarracks, onBuildDepot, onUpgrade, onCollect,
  onRecruit, onAssignCrew, onClose, onCollapse, notice, collapsed, onExpand,
  onCollectAll, onBoost, onTrade, depotBonus = 0,
}) {
  const selectedPlot = (plots || []).find((p) => p.id === selectedPlotId) || null;
  const selectedBuilding = selectedPlot
    ? (state.buildings || []).find((b) => b.plotId === selectedPlot.id) || null
    : null;
  const selectedArea = selectedPlot && selectedPlot.areaId
    ? (areas || []).find((a) => a.id === selectedPlot.areaId) || null
    : null;
  const selectedMaterial = selectedArea ? materialById(selectedArea.materialId) : null;
  // Whether this mining area already holds a mine: the first claim
  // in an area is free, every further mine costs 20 iron ore — and
  // the MINE button must price the real cost, not always FREE.
  const areaHasMine = selectedPlot && selectedPlot.kind === 'mine' && (state.buildings || []).some((b) => {
    const p = (plots || []).find((pp) => pp.id === b.plotId);
    return b.kind === 'mine' && p && p.areaId === selectedPlot.areaId;
  });
  // Whether the user already has barracks: the FIRST barracks is
  // FREE (Merlin, Dec 3, 2026), later ones cost 30 iron ore +
  // 15 silicon — the BARRACKS button must price the real cost,
  // same pattern as the mine pricing above.
  const hasBarracks = (state.buildings || []).some((b) => b.kind === 'barracks');
  // Rich vein on the selected plot (shown before claiming), the
  // waiting collect-all total, and whether any mine is boosted
  // (only one boost runs at a time).
  const selectedVein = selectedPlot && selectedPlot.kind === 'mine' ? richVeinFor(selectedPlot.id) : null;
  const selectedVeinSecondary = selectedVein && selectedVein.kind === 'dual'
    ? materialById(selectedVein.secondaryId)
    : null;
  const waitingTotal = (state.buildings || [])
    .filter((b) => b.kind === 'mine')
    .reduce((sum, b) => sum + Math.floor(b.accrued || 0) + Math.floor(b.accrued2 || 0), 0);
  const anyBoosted = (state.buildings || []).some((b) => b.kind === 'mine' && isBoosted(b));
  // Trade picks: from / to materials, one unit (3 → 1) per tap.
  const [tradeFrom, setTradeFrom] = useState('iron-ore');
  const [tradeTo, setTradeTo] = useState('silicon');
  const tradeSelectStyle = { background: '#1c0d06', color: '#f0dcc8', border: '1px solid #5a3220', borderRadius: 8, padding: '8px 6px', fontSize: 12 };

  // Menu graphics are DOM backgrounds (texturePath, not the 3D
  // load); a missing graphic falls back to the plain gradient.
  const panelBg = texturePath(mars2MenuSurface('panel'));
  const calloutBg = texturePath(mars2MenuSurface('callout'));
  const cardBg = texturePath(mars2MenuSurface('card'));
  const collapsedBg = texturePath(mars2MenuSurface('collapsed'));
  const swapFromBg = texturePath(mars2MenuSurface('swap-from'));
  const swapToBg = texturePath(mars2MenuSurface('swap-to'));
  const toastBg = texturePath(mars2MenuSurface('toast'));

  // Collapsed: a small chip in the same corner — build mode stays
  // on and the plots stay visible, so the user can see the land
  // they are building on. Tapping a plot reopens the full panel.
  if (collapsed) {
    return (
      <div
        role="group"
        aria-label="Mars 2 build mode collapsed"
        style={{
          position: 'absolute', top: 140 + MARS2_COMPASS_TOP_OFFSET_PX, right: 10, zIndex: 6,
          background: 'linear-gradient(rgba(16,7,3,0.96), rgba(16,7,3,0.96))',
          backgroundImage: collapsedBg ? `url(${collapsedBg})` : undefined, backgroundSize: 'cover',
          border: `1px solid ${ACCENT}`, borderRadius: 999, padding: '4px 6px',
          display: 'flex', alignItems: 'center', gap: 4,
        }}
      >
        <OrbButton accent={ACCENT} size={44} onClick={onExpand} ariaLabel="Open build panel">
          <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>⬢</span>
          <OrbLabel>BUILD</OrbLabel>
        </OrbButton>
        <OrbButton accent={ACCENT} size={44} onClick={onClose} ariaLabel="Exit build mode">
          <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>✕</span>
        </OrbButton>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Mars 2 build mode"
      style={{
        position: 'absolute', top: 140 + MARS2_COMPASS_TOP_OFFSET_PX, right: 10, zIndex: 6, width: 264,
        maxHeight: 'calc(100% - 300px)', overflowY: 'auto',
        background: 'linear-gradient(rgba(16,7,3,0.96), rgba(16,7,3,0.96))',
        backgroundImage: panelBg ? `url(${panelBg})` : undefined, backgroundSize: 'cover',
        border: `1px solid ${ACCENT}`, borderRadius: 14, padding: '12px 14px',
        color: '#f0dcc8', fontSize: 12, letterSpacing: 0.5,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <b style={{ color: ACCENT, letterSpacing: 3, fontSize: 13 }}>⬢ BUILD MODE</b>
        <OrbButton accent={ACCENT} size={44} onClick={onCollapse || onClose} ariaLabel="Collapse build panel">
          <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>✕</span>
        </OrbButton>
      </div>
      <div style={{ color: '#c99a78', marginTop: 4, lineHeight: 1.5 }}>
        Tap a glowing plot to build. Mines go only in the tinted mining areas.
      </div>

      {/* Starter guidance (Merlin, Nov 25): a zero-building user
          sees only unaffordable barracks and recruits and no pointer
          to the free mines. Say it plainly, above the selection, so
          it reads on ANY plot — barracks included. */}
      {(state.buildings || []).length === 0 && (
        <div style={{ marginTop: 10, border: '1px solid #9dffb0', borderRadius: 10, padding: '8px 10px', lineHeight: 1.5, background: 'rgba(157,255,176,0.07)', backgroundImage: calloutBg ? `url(${calloutBg})` : undefined, backgroundSize: 'cover' }}>
          <div style={{ color: '#9dffb0', letterSpacing: 2, fontSize: 11 }}>START HERE — FREE</div>
          <div style={{ marginTop: 4 }}>
            Your first mine in each tinted area is FREE — tap a pulsing plot and stake a claim.
            It earns 2/min on its own, no crew needed. Your first barracks is FREE too — build it,
            then recruit your first crew and put them on the mine to earn faster. Then build and upgrade more.
          </div>
        </div>
      )}

      {/* The shared materials wallet — the same backpack materials
          the rest of the ecosystem collects. */}
      <div style={{ marginTop: 10, lineHeight: 1.8, borderTop: '1px solid #5a3220', paddingTop: 8 }}>
        <div style={{ color: ACCENT, letterSpacing: 2, fontSize: 11 }}>MATERIALS</div>
        {['iron-ore', 'silicon', 'titanium-ore', 'water-ice'].map((id) => (
          <div key={id}>{walletText(wallet, id)}</div>
        ))}
        <div style={{ color: '#c99a78' }}>
          Crew {state.crewTotal || 0} · housed {barracksCapacity(state)} · idle {crewIdle(state)}
        </div>
        {depotBonus > 0 && (
          <div style={{ color: '#ffd24d' }}>
            📦 Depot storage +{depotBonus} on every mine
          </div>
        )}
      </div>

      {/* Selected plot */}
      {selectedPlot && (
        <div style={{ marginTop: 10, borderTop: '1px solid #5a3220', paddingTop: 8 }}>
          <div style={{ color: ACCENT, letterSpacing: 2, fontSize: 11 }}>
            {selectedPlot.kind === 'mine' ? `⛏ ${selectedArea ? selectedArea.name : 'MINING PLOT'}` : selectedPlot.kind === 'depot' ? '📦 DEPOT PLOT' : '▣ BARRACKS PLOT'}
          </div>
          {selectedMaterial && (
            <div style={{ marginTop: 2 }}>Yields {selectedMaterial.icon} {selectedMaterial.name}</div>
          )}
          {selectedVein && (
            <div style={{ marginTop: 2, color: '#ffd94d' }}>
              {selectedVein.kind === 'rich'
                ? '✦ RICH VEIN — this plot yields double'
                : `✦ RICH VEIN — also yields ${selectedVeinSecondary ? selectedVeinSecondary.name : selectedVein.secondaryId}`}
            </div>
          )}
          {!selectedBuilding && selectedPlot.kind === 'mine' && (
            <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              {/* Action orbs are 64 px so their labels fit whole:
                  at 52 px "COLLECT" clipped to "COLLEC" (Merlin's
                  Dec 4 video); a 64 px orb has 52 px of content. */}
              <OrbButton accent={ACCENT} size={64} onClick={() => onBuildMine(selectedPlot.id)} ariaLabel="Build a mine here">
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⛏</span>
                <OrbLabel>MINE</OrbLabel>
              </OrbButton>
              <span style={{ color: '#c99a78' }}>{costText(areaHasMine ? [...EXTRA_MINE_COST] : [])}</span>
            </div>
          )}
          {areaHasMine && !selectedBuilding && selectedPlot.kind === 'mine' && (
            <div style={{ color: '#c99a78', marginTop: 4 }}>
              This area already has a mine — another costs 20 iron ore.
            </div>
          )}
          {!selectedBuilding && selectedPlot.kind === 'barracks' && (
            <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <OrbButton accent={ACCENT} size={64} onClick={() => onBuildBarracks(selectedPlot.id)} ariaLabel="Build barracks here">
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>▣</span>
                <OrbLabel>BARRACKS</OrbLabel>
              </OrbButton>
              <span style={{ color: '#c99a78' }}>{hasBarracks ? costText(buildCost('barracks', 1)) : 'FREE — your first barracks'}</span>
            </div>
          )}
          {!selectedBuilding && selectedPlot.kind === 'depot' && (
            <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <OrbButton accent={ACCENT} size={64} onClick={() => onBuildDepot(selectedPlot.id)} ariaLabel="Build a depot here">
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>📦</span>
                <OrbLabel>DEPOT</OrbLabel>
              </OrbButton>
              <span style={{ color: '#c99a78' }}>{costText(buildCost('depot', 1))}</span>
            </div>
          )}
          {!selectedBuilding && selectedPlot.kind === 'depot' && (
            <div style={{ color: '#c99a78', marginTop: 4 }}>
              A Depot raises every mine's max storage by {DEPOT_STORAGE_BONUS[0]} — upgrade it for more.
            </div>
          )}

          {selectedBuilding && (
            <BuildingRow
              building={selectedBuilding} plots={plots} areas={areas}
              onUpgrade={onUpgrade} onCollect={onCollect} onAssignCrew={onAssignCrew}
              compact={false} depotBonus={depotBonus} onBoost={onBoost} anyBoosted={anyBoosted} cardBg={cardBg}
            />
          )}
        </div>
      )}

      {/* All buildings */}
      {(state.buildings || []).length > 0 && (
        <div style={{ marginTop: 10, borderTop: '1px solid #5a3220', paddingTop: 8 }}>
          <div style={{ color: ACCENT, letterSpacing: 2, fontSize: 11 }}>YOUR BUILDINGS</div>
          {waitingTotal > 0 && onCollectAll && (
            <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <OrbButton accent={ACCENT} size={64} onClick={onCollectAll} ariaLabel="Collect every mine at once">
                <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>⬇</span>
                <OrbLabel>ALL</OrbLabel>
              </OrbButton>
              <span style={{ color: '#c99a78' }}>Collect all — {waitingTotal} units waiting</span>
            </div>
          )}
          {(state.buildings || []).map((b) => (
            <BuildingRow
              key={b.id} building={b} plots={plots} areas={areas}
              onUpgrade={onUpgrade} onCollect={onCollect} onAssignCrew={onAssignCrew}
              onSelectPlot={onSelectPlot} selected={selectedPlotId === b.plotId}
              depotBonus={depotBonus} onBoost={onBoost} anyBoosted={anyBoosted} cardBg={cardBg}
            />
          ))}
        </div>
      )}

      {/* Recruit crew */}
      <div style={{ marginTop: 10, borderTop: '1px solid #5a3220', paddingTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <OrbButton accent={ACCENT} size={64} onClick={onRecruit} ariaLabel="Recruit one crew member">
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>👷</span>
          <OrbLabel>RECRUIT</OrbLabel>
        </OrbButton>
        <span style={{ color: '#c99a78' }}>1 crew · {costText([...CREW_RECRUIT_COST])}</span>
      </div>
      {/* Trade (Merlin, Dec 6, 2026): convert one resource into
          another — ships need all four. Provisional rate 3 → 1. */}
      <div style={{ marginTop: 10, borderTop: '1px solid #5a3220', paddingTop: 8 }}>
        <div style={{ color: ACCENT, letterSpacing: 2, fontSize: 11 }}>TRADE — {TRADE_RATE_IN} → {TRADE_RATE_OUT} (PROVISIONAL)</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select value={tradeFrom} onChange={(e) => setTradeFrom(e.target.value)} aria-label="Trade from material" style={{ ...tradeSelectStyle, backgroundImage: swapFromBg ? `url(${swapFromBg})` : undefined, backgroundSize: 'cover' }}>
            {['iron-ore', 'silicon', 'titanium-ore', 'water-ice'].map((id) => (
              <option key={id} value={id}>{materialById(id) ? materialById(id).name : id}</option>
            ))}
          </select>
          <span style={{ color: '#c99a78' }}>→</span>
          <select value={tradeTo} onChange={(e) => setTradeTo(e.target.value)} aria-label="Trade to material" style={{ ...tradeSelectStyle, backgroundImage: swapToBg ? `url(${swapToBg})` : undefined, backgroundSize: 'cover' }}>
            {['iron-ore', 'silicon', 'titanium-ore', 'water-ice'].map((id) => (
              <option key={id} value={id}>{materialById(id) ? materialById(id).name : id}</option>
            ))}
          </select>
          <OrbButton accent={ACCENT} size={64} onClick={() => { if (onTrade) onTrade(tradeFrom, tradeTo, 1); }} ariaLabel="Trade 3 of the first material for 1 of the second">
            <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>⇄</span>
            <OrbLabel>TRADE</OrbLabel>
          </OrbButton>
        </div>
        <div style={{ color: '#c99a78', marginTop: 4 }}>
          {TRADE_RATE_IN} {materialById(tradeFrom) ? materialById(tradeFrom).name : tradeFrom} → {TRADE_RATE_OUT} {materialById(tradeTo) ? materialById(tradeTo).name : tradeTo} per tap.
        </div>
      </div>

      {notice && (
        <div style={{ marginTop: 10, color: '#ffd9a0', lineHeight: 1.5, background: 'rgba(16,7,3,0.85)', backgroundImage: toastBg ? `url(${toastBg})` : undefined, backgroundSize: 'cover', border: '1px solid #5a3220', borderRadius: 10, padding: '8px 10px' }} role="status">{notice}</div>
      )}
    </div>
  );
}

function BuildingRow({ building, plots, areas, onUpgrade, onCollect, onAssignCrew, onSelectPlot, selected, compact = true, depotBonus = 0, onBoost, anyBoosted = false, cardBg }) {
  const plot = (plots || []).find((p) => p.id === building.plotId);
  const area = plot && plot.areaId ? (areas || []).find((a) => a.id === plot.areaId) : null;
  const mat = area ? materialById(area.materialId) : null;
  const cost = upgradeCost(building);
  const fullness = building.kind === 'mine' ? mineFullness(building, depotBonus) : null;
  const boosted = building.kind === 'mine' && isBoosted(building);
  const boostMinsLeft = boosted ? Math.max(1, Math.ceil((building.boostUntilMs - Date.now()) / 60000)) : 0;
  const vein = building.kind === 'mine' ? (building.vein || null) : null;
  const veinSecondary = vein && vein.kind === 'dual' ? materialById(vein.secondaryId) : null;
  const blockedByOther = anyBoosted && !boosted;
  return (
    <div
      style={{
        marginTop: 8, padding: 8, borderRadius: 10,
        border: selected ? `1px solid ${ACCENT}` : '1px solid #5a3220',
        background: selected ? 'rgba(224,120,64,0.12)' : 'rgba(0,0,0,0.25)',
        backgroundImage: cardBg ? `url(${cardBg})` : undefined, backgroundSize: 'cover',
        cursor: onSelectPlot ? 'pointer' : 'default',
      }}
      onClick={onSelectPlot ? () => onSelectPlot(building.plotId) : undefined}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <b>{building.kind === 'mine' ? `⛏ Mine — ${area ? area.name : ''}` : building.kind === 'depot' ? '📦 Depot' : '▣ Barracks'}</b>
        <span style={{ color: ACCENT }}>TIER {building.tier}</span>
      </div>
      {building.kind === 'mine' && (
        <div style={{ marginTop: 4, lineHeight: 1.6 }}>
          <div>{mat ? `${mat.icon} ${mat.name}` : ''} · {mineOutputPerMin(building)}/min{boosted ? ' ⚡×2' : ''} · holds {fullness.stored}/{fullness.cap}{fullness.full ? ' — FULL' : ''}</div>
          {/* Fullness bar: fills as the mine stores, so the cap reads at a glance. */}
          <div style={{ marginTop: 4, height: 6, borderRadius: 999, background: '#3a1c0d', overflow: 'hidden' }}>
            <div style={{ width: `${Math.min(100, fullness.pct * 100)}%`, height: '100%', background: fullness.full ? '#9dffb0' : '#e07840' }} />
          </div>
          {vein && (
            <div style={{ color: '#ffd94d' }}>
              {vein.kind === 'rich' ? '✦ RICH VEIN — double output' : `✦ RICH VEIN — also yields ${veinSecondary ? veinSecondary.name : vein.secondaryId}`}
            </div>
          )}
          {boosted && (
            <div style={{ color: '#ffd94d' }}>⚡ BOOSTED ×2 — ends in {boostMinsLeft} min</div>
          )}
          <div>Crew {building.crew || 0}/{MINE_CREW_SLOTS[building.tier - 1]}{(building.crew || 0) > 0 ? ' · auto-collects' : ''}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <OrbButton accent={ACCENT} size={64} onClick={(e) => { e.stopPropagation(); onCollect(building.id); }} ariaLabel="Collect mined materials">
              <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>⬇</span>
              <OrbLabel>COLLECT</OrbLabel>
            </OrbButton>
            <OrbButton accent={ACCENT} size={64} onClick={(e) => { e.stopPropagation(); onAssignCrew(building.id, 1); }} ariaLabel="Assign one crew to this mine">
              <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>＋</span>
              <OrbLabel>CREW +</OrbLabel>
            </OrbButton>
            {(building.crew || 0) > 0 && (
              <OrbButton accent={ACCENT} size={64} onClick={(e) => { e.stopPropagation(); onAssignCrew(building.id, -1); }} ariaLabel="Pull one crew off this mine">
                <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>－</span>
                <OrbLabel>CREW −</OrbLabel>
              </OrbButton>
            )}
            {!boosted && onBoost && (
              <OrbButton accent="#ffd94d" size={64} onClick={(e) => { e.stopPropagation(); onBoost(building.id); }} ariaLabel={`Boost this mine — double output for ${Math.round(BOOST_DURATION_MS / 60000)} minutes`}>
                <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>⚡</span>
                <OrbLabel>BOOST</OrbLabel>
              </OrbButton>
            )}
          </div>
          {!boosted && (
            <div style={{ color: '#c99a78', marginTop: 4 }}>
              Boost: {costText([...BOOST_COST])} · {Math.round(BOOST_DURATION_MS / 60000)} min ×2{blockedByOther ? ' · another mine is boosted' : ''}
            </div>
          )}
        </div>
      )}
      {building.kind === 'barracks' && (
        <div style={{ marginTop: 4, color: '#c99a78' }}>
          Houses {BARRACKS_CREW_CAPACITY[building.tier - 1]} crew
        </div>
      )}
      {building.kind === 'depot' && (
        <div style={{ marginTop: 4, color: '#c99a78', lineHeight: 1.6 }}>
          <div>Raises every mine's max storage by {DEPOT_STORAGE_BONUS[building.tier - 1]}</div>
          <div style={{ color: '#ffd24d' }}>Total Depot storage +{depotBonus}</div>
        </div>
      )}
      {cost && (
        <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <OrbButton accent={ACCENT} size={64} onClick={(e) => { e.stopPropagation(); onUpgrade(building.id); }} ariaLabel={`Upgrade to tier ${building.tier + 1}`}>
            <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>⬆</span>
            <OrbLabel>UPGRADE</OrbLabel>
          </OrbButton>
          <span style={{ color: '#c99a78' }}>Tier {building.tier + 1} · {costText(cost)}</span>
        </div>
      )}
      {!cost && (
        <div style={{ marginTop: 4, color: '#9dffb0' }}>{building.kind === 'depot' ? 'Top tier — biggest storage.' : 'Top tier — biggest output.'}</div>
      )}
    </div>
  );
}
