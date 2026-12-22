// tests/renewal-plan.test.mjs — Headless tests for the Renewal Plan data
// (lib/renewal-plan.js) and its module-route integrity.
// Run: node tests/renewal-plan.test.mjs (from the repo root). No browser,
// no network.
//
// Covers: exactly 8 nodes in order with ids node-1..node-8; Merlin's titles
// and descriptions VERBATIM (never rewritten); every node carries its
// original catbox demo video; every "built" node deep-links to a launcher
// module route that actually exists on disk under app/ (no invented
// routes); the prototype node (4) has no module but keeps its honest
// original-prototype link; the future node (8) has neither module nor
// original link and is marked future; helper functions behave. Plus the
// Dec 22 2026 chain framing: eight parts, Atlantis number seven, Beyond
// the Gods last, digital-first/backwards, physical forwards, honest
// statuses (Aura prototype, Beyond future, physical not built yet).

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  PLAN_TITLE,
  PLAN_SUBTITLE,
  PLAN_ROUTE,
  PLAN_CHAIN,
  PLAN_CHAIN_ROLES,
  RENEWAL_PLAN_NODES,
  getNode,
  isBuilt,
  nodeAnchor,
  builtNodes,
  statusLabel,
} from '../lib/renewal-plan.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.join(__dirname, '..', 'app');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('ok -', name);
}

// --- Merlin's verbatim copy (source: renewalTimeline array, Gemini history) ---
const VERBATIM = [
  ['OUTDOOR AIR PURIFIERS',
   'Air purifiers that utilize tensegrity technology and filter pollutants out of the air and push out clean air.',
   'https://files.catbox.moe/dwurko.mp4', 'https://air-filter-model.vercel.app', '/aetheris', 'built'],
  ['PURIFIER INSTALLATION TRACKING SYSTEM',
   'A system designed to track aetheris model installations and maintenance data.',
   'https://files.catbox.moe/nfbuhd.mp4', 'https://olympus-aetheris.vercel.app', '/olympus-aetheris', 'built'],
  ['AETHERIS BUSINESS MODEL',
   'The detailed spec analysis of Aetheris.',
   'https://files.catbox.moe/ssl22k.mp4', 'https://aetheris-business-model.vercel.app', '/aetheris', 'built'],
  ['AURA GENESIS',
   'A car that uses wind turbine, solar panel and electric recycling technologies along with wind streaming tunnels built dynamically into the vehicle to allow less resistance, light weight travel with no combustion engine present.',
   'https://files.catbox.moe/gibhfj.mp4', 'https://aura-genesis.vercel.app', null, 'prototype'],
  ['LAND/WATER WASTE EXTRACTION',
   'Extraction for Smelting and Repurposing through Mordor Facility.',
   'https://files.catbox.moe/9c64ot.mp4', 'https://waste-extraction.vercel.app', '/waste-extraction', 'built'],
  ['MORDOR',
   'A smelting facility that refines waste into a reusable Karbonite material, to be formed into various products, starting with the foundation for Atlantis.',
   'https://files.catbox.moe/xt9bwl.mp4', 'https://mordor-smelting.vercel.app', '/mordor-smelting', 'built'],
  ['ATLANTIS',
   'A 40 Billion Kilogram floating island with a storm dome, housing a floating forest, residential and commercial facilities to act as a tourist hotspot.',
   'https://files.catbox.moe/fudw8l.mp4', 'https://atlantis-pi.vercel.app', '/atlantis', 'built'],
  ['BEYOND THE GODS',
   'A space resource mining program made to mine extraterrestrial resources for the purpose of growing international economies and finding stronger and replenishing resources.',
   'https://files.catbox.moe/nn50cs.mp4', null, null, 'future'],
];

check('plan header constants', () => {
  assert.equal(PLAN_TITLE, 'OLYMPUS MEET THE GODS RENEWAL PLAN');
  assert.equal(PLAN_SUBTITLE, 'RENEWAL PLAN TIMELINE (ZIG-ZAG)');
  assert.equal(PLAN_ROUTE, '/renewal-plan');
});

check('exactly 8 nodes, ids node-1..node-8, indexes 1..8', () => {
  assert.equal(RENEWAL_PLAN_NODES.length, 8);
  RENEWAL_PLAN_NODES.forEach((n, i) => {
    assert.equal(n.id, `node-${i + 1}`);
    assert.equal(n.index, i + 1);
  });
});

check('titles and descriptions are verbatim', () => {
  RENEWAL_PLAN_NODES.forEach((n, i) => {
    assert.equal(n.title, VERBATIM[i][0], `title mismatch at ${n.id}`);
    assert.equal(n.description, VERBATIM[i][1], `description mismatch at ${n.id}`);
  });
});

check('every node carries its original catbox demo video', () => {
  RENEWAL_PLAN_NODES.forEach((n, i) => {
    assert.equal(n.video, VERBATIM[i][2], `video mismatch at ${n.id}`);
    assert.match(n.video, /^https:\/\/files\.catbox\.moe\/[a-z0-9]+\.mp4$/);
  });
});

check('original links and statuses match the source', () => {
  RENEWAL_PLAN_NODES.forEach((n, i) => {
    assert.equal(n.originalLink, VERBATIM[i][3], `originalLink mismatch at ${n.id}`);
    assert.equal(n.status, VERBATIM[i][5], `status mismatch at ${n.id}`);
    if (n.originalLink) assert.ok(n.originalLink.startsWith('https://'));
  });
});

check('built nodes deep-link to real launcher module routes on disk', () => {
  RENEWAL_PLAN_NODES.forEach((n, i) => {
    assert.equal(n.module, VERBATIM[i][4], `module mismatch at ${n.id}`);
    if (n.status === 'built') {
      assert.ok(n.module, `${n.id} is built but has no module route`);
      const dir = path.join(APP_DIR, n.module.replace(/^\//, ''));
      assert.ok(existsSync(dir), `${n.id} module route ${n.module} missing on disk`);
      assert.ok(existsSync(path.join(dir, 'page.jsx')), `${n.id} module route ${n.module} has no page.jsx`);
    }
  });
});

check('prototype node keeps honest original link, verbatim module stays null', () => {
  const n = getNode('node-4');
  assert.equal(n.status, 'prototype');
  assert.equal(n.module, null); // Merlin's verbatim record untouched
  assert.equal(n.originalLink, 'https://aura-genesis.vercel.app');
  // Dec 22: top-level fullscreen 3D world added for the rest of the
  // list — prototype status stays honest inside it.
  assert.ok(existsSync(path.join(APP_DIR, 'aura-genesis', 'page.jsx')));
  assert.ok(existsSync(path.join(APP_DIR, 'beyond-the-gods', 'page.jsx')));
});

check('future node invents nothing', () => {
  const n = getNode('node-8');
  assert.equal(n.status, 'future');
  assert.equal(n.module, null);
  assert.equal(n.originalLink, null);
});

check('helpers behave', () => {
  assert.equal(getNode('node-3').title, 'AETHERIS BUSINESS MODEL');
  assert.equal(getNode('nope'), null);
  assert.equal(nodeAnchor(getNode('node-5')), '#node-5');
  assert.ok(isBuilt(getNode('node-1')));
  assert.ok(!isBuilt(getNode('node-4')));
  assert.ok(!isBuilt(getNode('node-8')));
  const built = builtNodes().map((n) => n.id);
  assert.deepEqual(built, ['node-1', 'node-2', 'node-3', 'node-5', 'node-6', 'node-7']);
});

check('chain framing: eight parts, Atlantis seven, Beyond last', () => {
  assert.equal(PLAN_CHAIN.atlantisIndex, 7);
  assert.equal(getNode('node-7').title, 'ATLANTIS');
  assert.equal(getNode('node-8').title, 'BEYOND THE GODS');
  assert.match(PLAN_CHAIN.heading, /Eight parts\. Atlantis is number seven\./);
  assert.match(PLAN_CHAIN.subheading, /number eight — Beyond the Gods, space mining/);
  assert.match(PLAN_CHAIN.digitalFirst, /started at the finish line/);
  assert.match(PLAN_CHAIN.digitalFirst, /gyro pod/);
  assert.match(PLAN_CHAIN.backwards, /Backwards is the only order that works/);
  assert.match(PLAN_CHAIN.backwards, /couch budget/);
  assert.match(PLAN_CHAIN.physicalForwards, /physical chain builds forwards, 1 through 6/);
  assert.match(PLAN_CHAIN.physicalForwards, /Mordor smelting waste into Karbonite/);
  assert.match(PLAN_CHAIN.physicalForwards, /Beyond the Gods comes last/);
});

check('chain honest status: digital built, Aura prototype, Beyond future', () => {
  assert.match(PLAN_CHAIN.honestStatus, /all eight parts now stand as connected 3D worlds/);
  assert.match(PLAN_CHAIN.honestStatus, /Aura Genesis \(4\) is still a physical prototype/);
  assert.match(PLAN_CHAIN.honestStatus, /Beyond the Gods \(8\) is a future physical program/);
  assert.match(PLAN_CHAIN.honestStatus, /physical factory, material, vehicle and island are not built yet/);
  assert.equal(statusLabel(getNode('node-1')), 'Digital module built');
  assert.equal(statusLabel(getNode('node-4')), 'Prototype');
  assert.equal(statusLabel(getNode('node-7')), 'Digital island built · number seven');
  assert.equal(statusLabel(getNode('node-8')), 'Future — not yet built');
  assert.equal(statusLabel(null), '');
});

check('every part has a chain role', () => {
  RENEWAL_PLAN_NODES.forEach((n) => {
    assert.ok(PLAN_CHAIN_ROLES[n.id], `${n.id} missing chain role`);
  });
  assert.match(PLAN_CHAIN_ROLES['node-6'], /Karbonite/);
  assert.match(PLAN_CHAIN_ROLES['node-7'], /number seven of eight/);
  assert.match(PLAN_CHAIN_ROLES['node-8'], /last in the chain/);
});

check('page surfaces the chain with honest statuses, no placeholders', () => {
  const page = readFileSync(
    path.join(__dirname, '..', 'app', 'renewal-plan', 'page.jsx'), 'utf8');
  for (const needle of [
    'ChainOverview', 'PLAN_CHAIN.heading', 'PLAN_CHAIN.honestStatus',
    'Digital first', 'Backwards, on purpose', 'Physical forwards',
    'You are here', 'statusLabel(node)', 'The eight parts, in order',
    'physical island waits on parts 1–6',
  ]) {
    assert.ok(page.includes(needle), `page missing: ${needle}`);
  }
  assert.doesNotMatch(page, /coming soon|under construction/i);
});

console.log(`\n${passed} renewal-plan tests passed`);
