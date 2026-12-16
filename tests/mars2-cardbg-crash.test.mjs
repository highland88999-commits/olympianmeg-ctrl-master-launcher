// Mars-2 cardBg crash regression (Merlin, Dec 16 2026: "Can't find
// variable cardBg"). Root cause: BuildingRow (a module-level
// component in BuildPanel.jsx) used `cardBg`, which was only defined
// inside the parent BuildPanel — the Jupiter 1 panel passes it as a
// prop, the Mars 2 copy never did. Opening build mode with a
// building present threw ReferenceError and killed the page chunk.
// The file-level AST ident audit missed it (cardBg IS declared in
// the file, just in the wrong scope), so this regression RENDERS
// the panel with a building — pre-fix it throws, post-fix it paints.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

test('BuildPanel renders a building row without cardBg ReferenceError', () => {
  const require = createRequire(path.join(ROOT, 'package.json'));
  const React = require('react');
  const { renderToString } = require('react-dom/server');
  const esbuild = require('esbuild');
  const src = readFileSync(path.join(ROOT, 'components/mars2/BuildPanel.jsx'), 'utf8');
  const { code } = esbuild.transformSync(src, { loader: 'jsx', format: 'cjs', jsx: 'automatic' });
  const buildMode = {
    MINE_CREW_SLOTS: 4, BARRACKS_CREW_CAPACITY: 6, DEPOT_STORAGE_BONUS: 50,
    buildCost: () => [], upgradeCost: () => [], CREW_RECRUIT_COST: [],
    EXTRA_MINE_COST: [], barracksCapacity: () => 6, crewIdle: () => 0,
    mineOutputPerMin: () => 2, depotStorageBonus: () => 0, mineCapacity: () => 100,
    mineFullness: () => ({ stored: 5, cap: 100, pct: 0.05, full: false }),
    isBoosted: () => false, BOOST_COST: [], BOOST_DURATION_MS: 600000,
    richVeinFor: () => null, TRADE_RATE_IN: 3, TRADE_RATE_OUT: 1,
  };
  const stubs = {
    react: React,
    '@/lib/mars2/build-mode': buildMode,
    '@/lib/economy/materials': { materialById: (id) => ({ id, name: id, icon: '◆' }) },
    '@/components/world/OrbButton': {
      __esModule: true,
      default: ({ children }) => React.createElement('button', null, children),
      OrbLabel: ({ children }) => React.createElement('span', null, children),
    },
    '@/lib/textures/catalog': { texturePath: () => '/textures/test-card.jpg' },
    '@/lib/mars2/wraps': { mars2MenuSurface: () => 'card' },
    './Mars2Compass': { MARS2_COMPASS_TOP_OFFSET_PX: 64 },
  };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', code)(
    (id) => stubs[id] ?? require(id), mod, mod.exports,
  );
  const BuildPanel = mod.exports.default;
  const html = renderToString(React.createElement(BuildPanel, {
    plots: [{ id: 'p1', kind: 'mine', areaId: 'iron' }],
    areas: [{ id: 'iron', name: 'Iron Flats', materialId: 'iron-ore' }],
    state: { buildings: [{ id: 'b1', kind: 'mine', plotId: 'p1', tier: 1, accrued: 5, crew: 1 }], crew: 1 },
    wallet: {}, selectedPlotId: 'p1',
    onSelectPlot: () => {}, onBuildMine: () => {}, onBuildBarracks: () => {},
    onBuildDepot: () => {}, onUpgrade: () => {}, onCollect: () => {},
    onRecruit: () => {}, onAssignCrew: () => {}, onClose: () => {},
    onCollapse: () => {}, notice: null, collapsed: false, onExpand: () => {},
    onCollectAll: () => {}, onBoost: () => {}, onTrade: () => {},
  }));
  assert.ok(html.includes('YOUR BUILDINGS'), 'buildings list renders');
  assert.ok(html.includes('Iron Flats'), 'building row renders with its area');
  assert.ok(html.includes('test-card.jpg'), 'card wrap background reaches the row');
});

test('BuildingRow receives cardBg as a prop at both call sites', () => {
  const src = readFileSync(path.join(ROOT, 'components/mars2/BuildPanel.jsx'), 'utf8');
  assert.ok(/function BuildingRow\(\{[^}]*\bcardBg\b/.test(src), 'cardBg is a BuildingRow prop');
  assert.equal((src.match(/cardBg=\{cardBg\}/g) || []).length, 2, 'both rows pass cardBg');
});
