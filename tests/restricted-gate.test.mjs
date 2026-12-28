// Restricted Sector gate: only olympiannexus@gmail.com passes,
// server-verified, no hardcoded passcode anywhere in the door.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RESTRICTED_GATE_EMAIL, isRestrictedGateEmail } from '../lib/skyscraper/restricted-gate.js';

assert.equal(RESTRICTED_GATE_EMAIL, 'olympiannexus@gmail.com');
assert.equal(isRestrictedGateEmail('olympiannexus@gmail.com'), true);
assert.equal(isRestrictedGateEmail('  OlympianNexus@Gmail.com '), true, 'case/space tolerant');
// The other owner account does NOT pass this door — single account only.
assert.equal(isRestrictedGateEmail('highland88999@gmail.com'), false);
assert.equal(isRestrictedGateEmail('olympiannexus@gmail.com.evil.example'), false);
assert.equal(isRestrictedGateEmail(''), false);
assert.equal(isRestrictedGateEmail(null), false);
assert.equal(isRestrictedGateEmail(undefined), false);

const page = readFileSync(new URL('../app/skyscraper/page.jsx', import.meta.url), 'utf8');
assert.ok(!page.includes('restrictedPassword'), 'no passcode state left in page');
assert.ok(!/type="password"/.test(page.split('RESTRICTED SECTOR')[1]?.split('SABER_FORGE_CUTSCENE')[0] || ''), 'no password field in restricted modal');
assert.ok(page.includes('/api/skyscraper/restricted-gate'), 'page asks the server gate');
assert.ok(page.includes('requestRestrictedAccess'), 'portal + GHOST orb share the gate check');

const route = readFileSync(new URL('../app/api/skyscraper/restricted-gate/route.js', import.meta.url), 'utf8');
assert.ok(route.includes('auth.getUser(token)'), 'route validates token server-side');
assert.ok(route.includes('isRestrictedGateEmail(data.user.email)'), 'route exact-matches session email');
assert.ok(!route.includes('isOwnerEmail'), 'route does not widen to owner list');

console.log('restricted-gate: all checks pass');
