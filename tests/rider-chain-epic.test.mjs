// Rider chain thinner/sharper/epic (Merlin, Dec 28 2026 late).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  CHAIN_LINK_STYLE as S, CHAIN_LINK_SPACING_M, CHAIN_MAX_LINKS,
  chainExtendLinkRadiusM, chainLinkTaper, chainThrowPlan,
} from '../lib/ghost-rider/chain.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n += 1; };
// Thinner: tube less than half the old 0.07 / coil 0.075.
ok(S.extendTubeM < 0.07 / 2 + 0.005 && S.extendTubeM > 0, 'extend tube thinner than half');
ok(S.coilTubeM < 0.075 / 2 + 0.005, 'coil tube thinner than half');
ok(S.coilRadiusM < 0.24, 'coil links smaller');
// Sharper: diamond section, long narrow oval, polished metal.
ok(S.radialSegments === 4, 'diamond cross-section ridge');
ok(S.ovalLong > 1.35 && S.ovalNarrow < 1, 'long narrow oval');
ok(S.metalness > 0.8 && S.roughness < 0.4, 'sharper specular');
// Epic: hotter burn, denser line + coil, snugger cinch.
ok(S.extendEmissive > 0.5 && S.coilEmissive > 0.9, 'burns hotter');
ok(CHAIN_LINK_SPACING_M < 0.45 && CHAIN_MAX_LINKS > 160, 'denser line');
ok(S.coilLinksPerTurn > 12 && S.coilTightM < 0.58, 'denser snugger coil');
// Radius grows gently, never balloons to the old 0.52.
ok(Math.abs(chainExtendLinkRadiusM(0) - 0.11) < 1e-9, 'near radius');
ok(Math.abs(chainExtendLinkRadiusM(300) - 0.27) < 1e-9, 'far radius capped slim');
ok(chainExtendLinkRadiusM(9999) === chainExtendLinkRadiusM(300), 'clamped');
ok(chainExtendLinkRadiusM(NaN) === chainExtendLinkRadiusM(0), 'junk safe');
// Taper hand -> tip, clamped.
ok(chainLinkTaper(0) > 1 && chainLinkTaper(1) < 1, 'tapers to a point');
ok(chainLinkTaper(0.5) < chainLinkTaper(0) && chainLinkTaper(0.5) > chainLinkTaper(1), 'monotonic');
ok(chainLinkTaper(-3) === chainLinkTaper(0) && chainLinkTaper(9) === chainLinkTaper(1), 'taper clamped');
// Plan still 300 m / 3 turns, denser count.
ok(chainThrowPlan(300).linkCount === 200 && chainThrowPlan(300).wrapTurns === 3, 'plan intact');
// Renderer wears the law, no chunky literals left.
const fx = readFileSync(new URL('../components/chain/ChainFx.jsx', import.meta.url), 'utf8');
ok(fx.includes('CHAIN_LINK_STYLE') && fx.includes('chainLinkTaper(l.f)'), 'ChainFx uses style law + taper');
ok(!fx.includes('0.07, 6, 10') && !fx.includes('[0.24, 0.075'), 'old chunky geometry gone');
ok(fx.includes('flatShading'), 'faceted sharp faces');
console.log(`rider-chain-epic ${n} checks pass`);
