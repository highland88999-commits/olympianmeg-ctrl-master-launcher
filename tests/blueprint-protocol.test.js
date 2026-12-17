// tests/blueprint-protocol.test.js
// Headless tests for the Blueprint Protocol module. Run: node tests/blueprint-protocol.test.js
// (from the repo root). No browser, no network — asserts on route source.
import { readFileSync } from 'fs';

let passed = 0;
let failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}

const src = readFileSync('app/blueprint-protocol/page.jsx', 'utf8');
const registry = readFileSync('lib/i18n/satellites.ts', 'utf8');
const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

// --- telemetry stripped ---
t('no central_telemetry', !/central_telemetry/.test(code));
t('no ipify', !/ipify/.test(code));
t('no track_ping uplink', !/track_ping/.test(code));
t('no supabase references', !/supabase/i.test(code));
t('no CDN script URLs', !/https:\/\/cdn\./.test(code) && !/cdnjs/.test(code) && !/unpkg/.test(code));
t('no hardcoded anon JWT', !/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9/.test(code));
t('no fetch() calls to third parties', !/fetch\(/.test(code));

// --- content & interactivity present ---
t('title is "Olympus | Blueprint Protocol"', /Olympus \| Blueprint Protocol/.test(src));
t('all sections defined incl. superseded original', /economics/.test(src) && /midas/.test(src) && /bp-original/.test(src));
t('original allocation matrix preserved (7 pillars, superseded section)', (src.match(/The Genesis Presale|Foundation Treasury|Aetheris R&D Pool|Ecosystem Forge|Philanthropy Pool|Valkyrie Rewards|Governance Buffer/g) || []).length >= 7);
t('epoch stepper present with 3 epochs', /EPOCHS/.test(src) && /Epoch 3: Scaled Infrastructure/.test(src));
t('canvas 2D particle vortex (no three.js)', /getContext\('2d'\)/.test(src) && !/THREE/.test(src));
t('document title set for launcher', /document\.title = TITLE/.test(src));

// --- Dec 2026 content audit: current plan, not the old claims ---
t('current domain olympusverse.com, old domain gone', /olympusverse\.com/.test(src) && !/nexusvortex\.ca/.test(src));
t('50/50 profit pot (users / Olympus)', /50\/50 profit pot/.test(src) && /50% to users/.test(src) && /50% to Olympus/.test(src));
t('aether gated: FINTRAC MSB + Bank of Canada RPAA', /FINTRAC/.test(src) && /money services business \(MSB\)/.test(src) && /Bank of Canada/.test(src) && /RPAA/.test(src));
t('no presale / no token sale / never public money pre-flip', /no presale, no token sale/.test(src) && /never public money/.test(src));
t('foundation is a separate legal entity', /separate legal entity/.test(src));
t('launch December 11, 2027', /December 11, 2027/.test(src));
t('original vision marked superseded, withdrawn claims named', /Superseded — original vision, preserved/.test(src) && /withdrawn/.test(src));

// --- phone layout guards ---
t('table stacks on phone (labelled rows, no min-width)', /data-label=/.test(src) && /\.bp-table \{ min-width: 0; \}/.test(src) && /attr\(data-label\)/.test(src));
t('particle canvas dimmed behind panels', /\.bp-canvas \{[\s\S]*?opacity: 0\.32/.test(src) && /\.bp-section \{[\s\S]*?rgba\(0,0,0,0\.86\)/.test(src));
t('epoch tabs opaque, no text-shadow ghost', /\.bp-epoch-tab \{[\s\S]*?rgba\(0,0,0,0\.94\)[\s\S]*?text-shadow: none/.test(src));
t('Top button bottom-left, clear of master portal', /\.bp-top \{[\s\S]*?left: 16px; right: auto;/.test(src));
t('wrap registry: 10 planned wraps', (src.match(/\/textures\/blueprint-protocol\//g) || []).length === 10);

t('registry links route /blueprint-protocol', registry.includes("route: \"/blueprint-protocol\"") && registry.includes("key: \"blueprint-protocol\""));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
