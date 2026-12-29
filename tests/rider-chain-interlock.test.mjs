// Rider chain interlocking, width 1/10 (Merlin, Dec 29 2026).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  CHAIN_LINK_STYLE as S, CHAIN_MAX_LINKS, CHAIN_RANGE_M, CHAIN_WRAP_TURNS,
  chainExtendLinkRadiusM, chainLinkWidthM, chainLinkLengthM,
  chainLinkPitchM, chainThrowPlan,
} from '../lib/ghost-rider/chain.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n += 1; };
const near = (a, b) => Math.abs(a - b) < 1e-9;
// Width exactly 1/10 of Dec 28 epic pass at near and far range.
// Old: 2*(0.11+0.032)*0.72 near, 2*(0.27+0.032)*0.72 far.
ok(near(chainLinkWidthM(0), 2 * (0.11 + 0.032) * 0.72 / 10), 'near width 1/10');
ok(near(chainLinkWidthM(300), 2 * (0.27 + 0.032) * 0.72 / 10), 'far width 1/10');
ok(near(S.extendTubeM, 0.0032) && near(S.coilTubeM, 0.0034), 'tubes 1/10');
ok(near(chainExtendLinkRadiusM(0), 0.011) && near(chainExtendLinkRadiusM(300), 0.027), 'radius 1/10');
ok(S.taperHand === 1 && S.taperTip === 1, 'no taper widens/narrows past 1/10');
// Interlocking: pitch < length at every range (threaded overlap),
// alternating planes 90 degrees.
for (const d of [0, 10, 50, 150, 300]) {
  ok(chainLinkPitchM(d) < chainLinkLengthM(d), `pitch threads at ${d}m`);
  ok(near(chainLinkPitchM(d), chainLinkLengthM(d) * 0.6), `pitch fraction ${d}m`);
}
ok(S.interlockDeg === 90, 'alternating 90-degree planes');
// Coil threads too: pitch around tight coil < coil link length.
const coilLen = 2 * (S.coilRadiusM + S.coilTubeM) * S.ovalLong;
ok((2 * Math.PI * S.coilTightM) / S.coilLinksPerTurn < coilLen, 'coil links thread tight');
ok((2 * Math.PI * S.coilLooseM) / S.coilLinksPerTurn < coilLen, 'coil links thread loose');
// Reach/wrap/burn law untouched; count fits instanced cap.
ok(CHAIN_RANGE_M === 300 && CHAIN_WRAP_TURNS === 3, '300m 3 turns intact');
const plan = chainThrowPlan(300);
ok(plan.linkCount <= CHAIN_MAX_LINKS && plan.linkCount > 2000, 'thousands threaded, capped');
ok(chainThrowPlan(30).linkCount > 300, 'near throw dense threaded');
// Readability from emissive, not thickness.
ok(S.extendEmissive >= 1.6 && S.coilEmissive >= 2.2, 'glow carries range readability');
// Renderer: one InstancedMesh per line/coil, alternating planes.
const fx = readFileSync(new URL('../components/chain/ChainFx.jsx', import.meta.url), 'utf8');
ok((fx.match(/<instancedMesh/g) || []).length === 2, 'extend+coil instanced');
ok(fx.includes('chainLinkWidthM(odist)') && fx.includes('chainLinkLengthM(odist)'), 'drawn size = law');
ok(fx.includes('Math.PI / 2, oyaw') && fx.includes('(i % 2) * (Math.PI / 2)'), '90-degree alternation both lines');
ok(!fx.includes('extendRefs') && !fx.includes('coilRefs'), 'no per-link meshes');
console.log(`rider-chain-interlock ${n} checks pass`);
