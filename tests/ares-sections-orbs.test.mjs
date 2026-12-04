// tests/ares-sections-orbs.test.mjs — ARES sections as orbs: every console
// section gets a plain-circle orb that opens it; sections fold up / open out.
// Run: node tests/ares-sections-orbs.test.mjs (from the repo root).
// No browser, no network — source-level checks on the console page and the
// orb module (components/ares/AresSections.jsx).
import { readFileSync } from 'fs';

let passed = 0;
let failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}
const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

const page = src('../app/ares/page.jsx');
const mod = src('../components/ares/AresSections.jsx');

const SECTION_IDS = [
  'threat', 'modules', 'top-lists', 'hive', 'command', 'cohorts', 'review',
  'scaling', 'events', 'learning', 'lists', 'users', 'attack', 'molly',
  'duomath', 'broadcast',
];

// --- 0. The orb module exists and the page imports it (not a second copy) ---
t('page imports the orb module',
  page.includes("from '@/components/ares/AresSections'"));
t('page imports the registry, shell and dock from the module',
  page.includes('ARES_SECTIONS, AresSection, AresOrbDock'));
t('module exports the registry', mod.includes('export const ARES_SECTIONS'));
t('module exports the shell', mod.includes('export function AresSection'));
t('module exports the dock', mod.includes('export function AresOrbDock'));
t('module exports the page glyphs it moved (Shield, Refresh)',
  mod.includes('export const GlyphShield') && mod.includes('export const GlyphRefresh'));
t('page defines no glyph of its own (single home for the glyphs)',
  !/const Glyph\w+ = /.test(page));

// --- 1. One registry entry per section, single source of truth ---
const regBlock = mod.match(/export const ARES_SECTIONS = \[([\s\S]*?)\n\];/);
t('registry ARES_SECTIONS exists in the module', !!regBlock);
if (regBlock) {
  const ids = [...regBlock[1].matchAll(/id: '([^']+)'/g)].map((m) => m[1]);
  t('registry has exactly 16 entries', ids.length === 16);
  t('registry ids are unique', new Set(ids).size === ids.length);
  t('registry ids match the console sections',
    SECTION_IDS.every((id) => ids.includes(id)) && ids.length === SECTION_IDS.length);
  const glyphs = [...regBlock[1].matchAll(/glyph: (\w+)/g)].map((m) => m[1]);
  t('every registry entry names a glyph component', glyphs.length === 16 && glyphs.every(Boolean));
  const titles = [...regBlock[1].matchAll(/title: '([^']+)'/g)].map((m) => m[1]);
  t('every registry entry has a shell title', titles.length === 16);
  const labels = [...regBlock[1].matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
  t('every registry entry has an orb label', labels.length === 16);
  const definedGlyphs = [...mod.matchAll(/const (Glyph\w+) = /g)].map((m) => m[1]);
  t('every registry glyph is defined in the module',
    glyphs.every((g) => definedGlyphs.includes(g)));
}

// --- 2. Every section is wrapped in a foldable shell ---
SECTION_IDS.forEach((id) => {
  t(`foldable shell for ${id}`, page.includes(`sectionProps('${id}')`));
});
t('shell hides the body with display:none when folded (panel stays mounted)',
  mod.includes("className={open ? '' : 'hidden'}"));
t('shell never unmounts the body on fold (no conditional render of children)',
  !mod.includes('{open &&'));
t('shell toggle carries aria-expanded', mod.includes('aria-expanded={open}'));
t('shell toggle controls the body region', mod.includes('aria-controls={`ares-body-${id}`}'));
t('shell header shows the section glyph and title',
  mod.includes('<Glyph size={14} />') && mod.includes('{title}'));

// --- 3. Orb dock: one plain-circle orb per section, from the registry ---
t('orb dock maps the registry (no second hard-coded list)',
  mod.includes('ARES_SECTIONS.map'));
t('orb opens its section on tap', mod.includes('onClick={() => onOpen(s.id)}'));
t('orb carries its section id', mod.includes('data-section-orb={s.id}'));
t('page renders the dock component (not inline markup)',
  page.includes('<AresOrbDock openSections={openSections} onOpen={openSection} />'));
t('orb circle is a plain circle (border-radius 9999px)',
  page.includes('border-radius: 9999px'));
t('orb circle has no image or video background',
  !/\.ares-orb-circle[^}]*url\(/.test(page) && !/\.ares-orb-circle[^}]*background-image/.test(page));
t('dock is labelled navigation', mod.includes('aria-label="Ares sections"'));

// --- 4. Open behaviour: orb opens + scrolls; header toggles; default all open ---
t('openSection sets the section open', page.includes('[id]: true'));
t('openSection scrolls the section into view', page.includes('scrollIntoView'));
t('sections default to open (console looks as it did before the orbs)',
  page.includes('ARES_SECTIONS.forEach((s) => { all[s.id] = true; })'));
t('shell props come from the single registry',
  page.includes("ARES_SECTIONS.find((x) => x.id === id)"));

// --- 5. Data flow untouched: 15 s tick, all eight loads, keep-last-good ---
t('silent refresh still every 15 s', page.includes('setInterval(tick, 15000)'));
[
  '/api/ares/events?limit=100', '/api/ares/agents', '/api/ares/blocks',
  '/api/ares/whitelist', '/api/ares/settings', '/api/ares/users',
  '/api/ares/trapped', '/api/ares/command',
].forEach((url) => {
  t(`load() still fetches ${url}`, page.includes(url));
});
t('users still update only when the response carries a users array',
  page.includes('if (Array.isArray(us.users)) setRegUsers(us.users)'));

// --- 6. Owner gate + layout untouched ---
t('locked screen still sealed to non-keepers',
  page.includes('Restricted to the throne'));
t('keeper gate check still in place', page.includes("fetch('/api/ares/gate'"));
t('pin wall still in place', page.includes("fetch('/api/molly/gate'"));
t('page never imports the server-only ares helpers',
  !page.includes('@/lib/ares/server'));
t('top grid keeps its spans', page.includes('md:col-span-3') && page.includes('md:col-span-2'));

// --- 7. Every panel still renders exactly once ---
[
  'ThreatGauge', 'ModuleToggles', 'TopLists', 'HivePanel', 'CommandPanel',
  'CohortsPanel', 'ReviewQueue', 'ScalingPolicyPanel', 'EventsFeed',
  'LearningPanel', 'ListsManager', 'UsersManager', 'AttackSources',
  'MollyPanel', 'DuoMathPanel', 'BroadcastStudio',
].forEach((name) => {
  t(`panel ${name} still rendered`, page.includes(`<${name}`));
});

console.log(`ares-sections-orbs: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
