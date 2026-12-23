import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { BC_REGISTER, BC_REGISTER_META, searchBcRegister } from '../lib/rem/bc-register.js';
assert.equal(BC_REGISTER.length, 161);
assert.equal(BC_REGISTER_META.remCount + BC_REGISTER_META.patchCount, 161);
for (const e of BC_REGISTER) {
  assert.ok(Number.isFinite(e.lat) && Number.isFinite(e.lon), e.name);
  assert.ok(searchBcRegister(e.name, 8).some((r) => r.name === e.name), `searchable ${e.name}`);
}
const page = readFileSync(new URL('../components/provinces/TrueSizeProvincePage.jsx', import.meta.url), 'utf8');
assert.ok(page.includes('REM · Reverse Engineered Maps'));
assert.ok(page.includes('CLOSE REM'));
assert.ok(page.includes('FLY THERE'));
console.log('bc-rem-connected PASS (161 searchable/reachable, REM directory in-world)');
