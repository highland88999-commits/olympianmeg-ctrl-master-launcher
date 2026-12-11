// components/jupiter1/Jupiter1BuildPanel.jsx
// JUPITER 1 — BUILD MODE panel (Merlin, Dec 8, 2026).
//
// The DOM side of build mode: what the user taps after tapping
// a plot. Shows the shared materials wallet (the same Mars-2
// materials the rest of the ecosystem collects, plus the helium
// balance), the selected plot and what can go on it, every helium
// mine with its tier, accrued helium and crew, and the crew-deck
// + depot controls. All actions arrive as callbacks from the
// page — this panel decides nothing, it only shows. Circle orbs
// for actions (orb law); the panel itself is a sheet, not a
// button. No rich veins, no boost in this round. Trade (resource
// swap) IS in scope since Dec 8, 2026 — it arrives as the onTrade
// callback, same as every other action.
// Accent: helium pale #f4f8ff on a deep Jupiter dusk background.

'use client';
import { useState } from 'react';
import {
  heliumBuildCost, upgradeCost, CREW_RECRUIT_COST, EXTRA_MINE_COST,
  crewDeckCapacity, crewIdle, mineOutputPerMin, mineCapacity, mineFullness,
} from '@/lib/jupiter1/build-mode';
import { materialById } from '@/lib/economy/materials';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { texturePath } from '@/lib/textures/catalog';
import { jupiter1MenuSurface } from '@/lib/jupiter1/wraps';

const ACCENT = '#f4f8ff';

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

export default function Jupiter1BuildPanel({
  plots, areas, state, wallet, selectedPlotId,
  onSelectPlot, onBuildMine, onBuildCrewDeck, onBuildDepot, onUpgrade, onCollect,
  onRecruit, onAssignCrew, onClose, onCollapse, notice, collapsed, onExpand,
  onCollectAll, depotBonus = 0, onTrade,
}) {
  const selectedPlot = (plots || []).find((p) => p.id === selectedPlotId) || null;
  const selectedBuilding = selectedPlot
    ? (state.buildings || []).find((b) => b.plotId === selectedPlot.id) || null
    : null;
  const selectedArea = selectedPlot && selectedPlot.areaId
    ? (areas || []).find((a) => a.id === selectedPlot.areaId) || null
    : null;
  // Whether this approach area already holds a mine: the first
  // claim in an area is free, every further mine costs 20 iron
  // ore — and the MINE button must price the real cost, not
  // always FREE.
  const areaHasMine = selectedPlot && selectedPlot.kind === 'mine' && (state.buildings || []).some((b) => {
    const p = (plots || []).find((pp) => pp.id === b.plotId);
    return b.kind === 'mine' && p && p.areaId === selectedPlot.areaId;
  });
  const hasCrewDeck = (state.buildings || []).some((b) => b.kind === 'crew-deck');
  const waitingTotal = (state.buildings || [])
    .filter((b) => b.kind === 'mine')
    .reduce((sum, b) => sum + Math.floor(b.accrued || 0), 0);
  // Trade (resource swap, mirror of Mars 2): two selects + a TRADE orb.
  const [tradeFrom, setTradeFrom] = useState('iron-ore');
  const [tradeTo, setTradeTo] = useState('silicon');
  const tradeSelectStyle = { background: '#0b1020', color: '#f4f8ff', border: '1px solid #3a4a66', borderRadius: 8, padding: '8px 6px', fontSize: 12 };

  // Menu graphics are DOM backgrounds (texturePath, not the 3D
  // load); a missing graphic falls back to the plain gradient.
  const panelBg = texturePath(jupiter1MenuSurface('panel'));
  const calloutBg = texturePath(jupiter1MenuSurface('callout'));
  const cardBg = texturePath(jupiter1MenuSurface('card'));
  const collapsedBg = texturePath(jupiter1MenuSurface('collapsed'));
  const swapFromBg = texturePath(jupiter1MenuSurface('swap-from'));
  const swapToBg = texturePath(jupiter1MenuSurface('swap-to'));

  if (collapsed) {
    return (
      <div
        role="group"
        aria-label="Jupiter 1 build mode collapsed"
        style={{
          position: 'absolute', top: 116, right: 84, zIndex: 6,
          background: 'linear-gradient(rgba(8,12,28,0.96), rgba(8,12,28,0.96))',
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
      aria-label="Jupiter 1 build mode"
      style={{
        position: 'absolute', top: 116, right: 84, zIndex: 6, width: 264,
        maxHeight: 'calc(100% - 252px)', overflowY: 'auto',
        background: 'linear-gradient(rgba(8,12,28,0.96), rgba(8,12,28,0.96))',
        backgroundImage: panelBg ? `url(${panelBg})` : undefined, backgroundSize: 'cover',
        border: `1px solid ${ACCENT}`, borderRadius: 14, padding: '12px 14px',
        color: '#dfe8f5', fontSize: 12, letterSpacing: 0.5,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <b style={{ color: ACCENT, letterSpacing: 3, fontSize: 13 }}>⬢ BUILD MODE</b>
        <OrbButton accent={ACCENT} size={44} onClick={onCollapse || onClose} ariaLabel="Collapse build panel">
          <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>✕</span>
        </OrbButton>
      </div>
      <div style={{ color: '#9fb2cc', marginTop: 4, lineHeight: 1.5 }}>
        Skim helium from the atmosphere — no solid ground, just clouds and storms.
        Tap a glowing plot to build. Helium rigs go only on the approach plots.
      </div>

      {(state.buildings || []).length === 0 && (
        <div style={{ marginTop: 10, border: '1px solid #9dffb0', borderRadius: 10, padding: '8px 10px', lineHeight: 1.5, background: 'rgba(157,255,176,0.07)', backgroundImage: calloutBg ? `url(${calloutBg})` : undefined, backgroundSize: 'cover' }}>
          <div style={{ color: '#9dffb0', letterSpacing: 2, fontSize: 11 }}>START HERE — FREE</div>
          <div style={{ marginTop: 4 }}>
            Your first helium mine in each approach area is FREE — tap a pulsing plot and stake a claim.
            It skims 2 helium/min on its own, no crew needed. Your first crew deck is FREE too — build it,
            then recruit your first crew and put them on the rig to skim faster. Then build and upgrade more.
          </div>
        </div>
      )}

      {/* The shared materials wallet — the same backpack
          materials the rest of the ecosystem collects, plus helium. */}
      <div style={{ marginTop: 10, lineHeight: 1.8, borderTop: '1px solid #3a4a66', paddingTop: 8 }}>
        <div style={{ color: ACCENT, letterSpacing: 2, fontSize: 11 }}>MATERIALS</div>
        {['iron-ore', 'silicon', 'titanium-ore', 'water-ice'].map((id) => (
          <div key={id}>{walletText(wallet, id)}</div>
        ))}
        <div>🎈 Helium: {wallet.helium || 0}</div>
        <div style={{ color: '#9fb2cc' }}>
          Crew {state.crewTotal || 0} · housed {crewDeckCapacity(state)} · idle {crewIdle(state)}
        </div>
        {depotBonus > 0 && (
          <div style={{ color: '#ffd24d' }}>
            📦 Depot storage +{depotBonus} on every mine
          </div>
        )}
      </div>

      {/* All buildings */}
      {(state.buildings || []).length > 0 && (
        <div style={{ marginTop: 10, borderTop: '1px solid #3a4a66', paddingTop: 8 }}>
          <div style={{ color: ACCENT, letterSpacing: 2, fontSize: 11 }}>YOUR BUILDINGS</div>
          {waitingTotal > 0 && onCollectAll && (
            <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <OrbButton accent={ACCENT} size={64} onClick={onCollectAll} ariaLabel="Collect every mine at once">
                <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>⬇</span>
                <OrbLabel>ALL</OrbLabel>
              </OrbButton>
              <span style={{ color: '#9fb2cc' }}>Collect all — {waitingTotal} helium waiting</span>
            </div>
          )}
          {(state.buildings || []).map((b) => (
            <BuildingRow
              key={b.id} building={b} plots={plots} areas={areas}
              onUpgrade={onUpgrade} onCollect={onCollect} onAssignCrew={onAssignCrew}
              onSelectPlot={onSelectPlot} selected={selectedPlotId === b.plotId}
              depotBonus={depotBonus} cardBg={cardBg}
            />
          ))}
        </div>
      )}

      {/* Selected plot */}
      {selectedPlot && (
        <div style={{ marginTop: 10, borderTop: '1px solid #3a4a66', paddingTop: 8 }}>
          <div style={{ color: ACCENT, letterSpacing: 2, fontSize: 11 }}>
            {selectedPlot.kind === 'mine' ? `🎈 ${selectedArea ? selectedArea.name : 'HELIUM PLOT'}` : selectedPlot.kind === 'depot' ? '📦 DEPOT PLOT' : '▣ CREW DECK PLOT'}
          </div>
          {selectedPlot.kind === 'mine' && (
            <div style={{ marginTop: 2 }}>Skims 🎈 Helium from the atmosphere</div>
          )}
          {!selectedBuilding && selectedPlot.kind === 'mine' && (
            <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <OrbButton accent={ACCENT} size={64} onClick={() => onBuildMine(selectedPlot.id)} ariaLabel="Build a helium mine here">
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>🎈</span>
                <OrbLabel>MINE</OrbLabel>
              </OrbButton>
              <span style={{ color: '#9fb2cc' }}>{costText(areaHasMine ? [...EXTRA_MINE_COST] : [])}</span>
            </div>
          )}
          {areaHasMine && !selectedBuilding && selectedPlot.kind === 'mine' && (
            <div style={{ color: '#9fb2cc', marginTop: 4 }}>
              This approach already has a rig — another costs 20 iron ore.
            </div>
          )}
          {!selectedBuilding && selectedPlot.kind === 'crew-deck' && (
            <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <OrbButton accent={ACCENT} size={64} onClick={() => onBuildCrewDeck(selectedPlot.id)} ariaLabel="Build a crew deck here">
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>▣</span>
                <OrbLabel>DECK</OrbLabel>
              </OrbButton>
              <span style={{ color: '#9fb2cc' }}>{hasCrewDeck ? costText(heliumBuildCost('crew-deck', 1)) : 'FREE — your first crew deck'}</span>
            </div>
          )}
          {!selectedBuilding && selectedPlot.kind === 'depot' && (
            <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <OrbButton accent={ACCENT} size={64} onClick={() => onBuildDepot(selectedPlot.id)} ariaLabel="Build a depot here">
                <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>📦</span>
                <OrbLabel>DEPOT</OrbLabel>
              </OrbButton>
              <span style={{ color: '#9fb2cc' }}>{costText(heliumBuildCost('depot', 1))}</span>
            </div>
          )}
          {!selectedBuilding && selectedPlot.kind === 'depot' && (
            <div style={{ color: '#9fb2cc', marginTop: 4 }}>
              A Depot raises every rig&apos;s max helium storage — upgrade it for more.
            </div>
          )}

          {selectedBuilding && (
            <BuildingRow
              building={selectedBuilding} plots={plots} areas={areas}
              onUpgrade={onUpgrade} onCollect={onCollect} onAssignCrew={onAssignCrew}
              compact={false} depotBonus={depotBonus} cardBg={cardBg}
            />
          )}
        </div>
      )}

      {/* Recruit crew */}
      <div style={{ marginTop: 10, borderTop: '1px solid #3a4a66', paddingTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <OrbButton accent={ACCENT} size={64} onClick={onRecruit} ariaLabel="Recruit one crew member">
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>👷</span>
          <OrbLabel>RECRUIT</OrbLabel>
        </OrbButton>
        <span style={{ color: '#9fb2cc' }}>1 crew · {costText([...CREW_RECRUIT_COST])}</span>
      </div>

      {/* Trade (resource swap, mirror of Mars 2): convert one resource
          into another — ships need all four. Provisional rate 3 → 1. */}
      {onTrade && (
        <div style={{ marginTop: 10, borderTop: '1px solid #3a4a66', paddingTop: 8 }}>
          <div style={{ color: ACCENT, letterSpacing: 2, fontSize: 11 }}>TRADE — 3 → 1 (PROVISIONAL)</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <select value={tradeFrom} onChange={(e) => setTradeFrom(e.target.value)} aria-label="Trade from material" style={{ ...tradeSelectStyle, backgroundImage: swapFromBg ? `url(${swapFromBg})` : undefined, backgroundSize: 'cover' }}>
              {['iron-ore', 'silicon', 'titanium-ore', 'water-ice'].map((id) => (
                <option key={id} value={id}>{materialById(id) ? materialById(id).name : id}</option>
              ))}
            </select>
            <span style={{ color: '#9fb2cc' }}>→</span>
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
          <div style={{ color: '#9fb2cc', marginTop: 4 }}>
            3 {materialById(tradeFrom) ? materialById(tradeFrom).name : tradeFrom} → 1 {materialById(tradeTo) ? materialById(tradeTo).name : tradeTo} per tap.
          </div>
        </div>
      )}

      {notice && (
        <div style={{ marginTop: 10, color: '#ffd9a0', lineHeight: 1.5 }} role="status">{notice}</div>
      )}
    </div>
  );
}

function BuildingRow({ building, plots, areas, onUpgrade, onCollect, onAssignCrew, onSelectPlot, selected, compact = true, depotBonus = 0, cardBg }) {
  const plot = (plots || []).find((p) => p.id === building.plotId);
  const area = plot && plot.areaId ? (areas || []).find((a) => a.id === plot.areaId) : null;
  const cost = upgradeCost(building);
  const fullness = building.kind === 'mine' ? mineFullness(building, depotBonus) : null;
  const capacity = building.kind === 'mine' ? mineCapacity(building, depotBonus) : 0;
  return (
    <div
      style={{
        marginTop: 8, padding: 8, borderRadius: 10,
        border: selected ? `1px solid ${ACCENT}` : '1px solid #3a4a66',
        background: selected ? 'rgba(244,248,255,0.10)' : 'rgba(0,0,0,0.25)',
        backgroundImage: cardBg ? `url(${cardBg})` : undefined, backgroundSize: 'cover',
        cursor: onSelectPlot ? 'pointer' : 'default',
      }}
      onClick={onSelectPlot ? () => onSelectPlot(building.plotId) : undefined}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <b>{building.kind === 'mine' ? `🎈 Rig — ${area ? area.name : ''}` : building.kind === 'depot' ? '📦 Depot' : '▣ Crew deck'}</b>
        <span style={{ color: ACCENT }}>TIER {building.tier}</span>
      </div>
      {building.kind === 'mine' && (
        <div style={{ marginTop: 4, lineHeight: 1.6 }}>
          <div>🎈 Helium · {mineOutputPerMin(building)}/min · holds {fullness.stored}/{capacity}{fullness.full ? ' — FULL' : ''}</div>
          <div style={{ marginTop: 4, height: 6, borderRadius: 999, background: '#22304a', overflow: 'hidden' }}>
            <div style={{ width: `${Math.min(100, fullness.pct * 100)}%`, height: '100%', background: fullness.full ? '#9dffb0' : '#f4f8ff' }} />
          </div>
          <div>Crew {building.crew || 0}/{(building.tier === 1 ? 2 : building.tier === 2 ? 4 : 6)}{(building.crew || 0) > 0 ? ' · auto-collects' : ''}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <OrbButton accent={ACCENT} size={64} onClick={(e) => { e.stopPropagation(); onCollect(building.id); }} ariaLabel="Collect helium">
              <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>⬇</span>
              <OrbLabel>COLLECT</OrbLabel>
            </OrbButton>
            <OrbButton accent={ACCENT} size={64} onClick={(e) => { e.stopPropagation(); onAssignCrew(building.id, 1); }} ariaLabel="Assign one crew to this rig">
              <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>＋</span>
              <OrbLabel>CREW +</OrbLabel>
            </OrbButton>
            {(building.crew || 0) > 0 && (
              <OrbButton accent={ACCENT} size={64} onClick={(e) => { e.stopPropagation(); onAssignCrew(building.id, -1); }} ariaLabel="Pull one crew off this rig">
                <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>－</span>
                <OrbLabel>CREW −</OrbLabel>
              </OrbButton>
            )}
          </div>
        </div>
      )}
      {building.kind === 'crew-deck' && (
        <div style={{ marginTop: 4, color: '#9fb2cc' }}>
          Houses {building.tier === 1 ? 4 : building.tier === 2 ? 8 : 12} crew
        </div>
      )}
      {building.kind === 'depot' && (
        <div style={{ marginTop: 4, color: '#9fb2cc', lineHeight: 1.6 }}>
          <div>Raises every rig&apos;s max helium storage</div>
          <div style={{ color: '#ffd24d' }}>Total Depot storage +{depotBonus}</div>
        </div>
      )}
      {cost && (
        <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <OrbButton accent={ACCENT} size={64} onClick={(e) => { e.stopPropagation(); onUpgrade(building.id); }} ariaLabel={`Upgrade to tier ${building.tier + 1}`}>
            <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>⬆</span>
            <OrbLabel>UPGRADE</OrbLabel>
          </OrbButton>
          <span style={{ color: '#9fb2cc' }}>Tier {building.tier + 1} · {costText(cost)}</span>
        </div>
      )}
      {!cost && (
        <div style={{ marginTop: 4, color: '#9dffb0' }}>{building.kind === 'depot' ? 'Top tier — biggest storage.' : 'Top tier — biggest output.'}</div>
      )}
    </div>
  );
}
