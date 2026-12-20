import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { mergeIdentity, unifiedRedirect, canonicalProfileUrl, PROFILE_SECTIONS } from './unified.js';
import { PROFILE_WRAPS } from './wraps.js';

assert.equal(unifiedRedirect('/oasis/profile'), '/profile#avatar');
assert.equal(unifiedRedirect('/battleship/profile'), '/profile#avatar');
assert.equal(unifiedRedirect('/user-profile'), '/profile#reader-shelf');
assert.equal(unifiedRedirect('/vault'), '/profile#reader-shelf');
assert.equal(unifiedRedirect('/u/edit'), '/profile#identity');
assert.equal(unifiedRedirect('/creator'), '/profile#creations');
assert.equal(unifiedRedirect('/agora/profile/abc-123'), '/profile?user=abc-123#posts');
assert.equal(unifiedRedirect('/u/merlin', { v: 'business' }), '/profile?username=merlin&v=business#posts');
assert.equal(unifiedRedirect('/store/creator/u1'), '/profile?user=u1#storefront');

const m = mergeIdentity({
  account: { user_id: 'u1', display_name: 'Merlin', username: 'merlin', avatar_url: 'a.jpg', bio: 'hi' },
  agora: { display_name: 'AgoraName', bio: 'agora bio' },
  oasis: { callsign: 'MERLINAMBROS', avatar: 'ember', avatar_glb: 'warden', avatar_tint: '#f00', boss_wins: [{ bossId: 'x' }] },
  local: { displayName: 'Local', callsign: 'LOCAL' },
});
assert.equal(m.name, 'Merlin');
assert.equal(m.callsign, 'MERLINAMBROS'); // Oasis primary
assert.equal(m.frame, 'warden');
assert.equal(m.sigil, 'ember');
assert.equal(m.bossWins.length, 1);
const empty = mergeIdentity({});
assert.equal(empty.name, 'Player'); assert.equal(empty.frame, 'scout');
assert.equal(canonicalProfileUrl({ username: 'a b' }), '/profile?username=a%20b');
assert.equal(PROFILE_SECTIONS.length, 14);
// Dec 19 audit: every nav orb must land on a real anchor on the
// one profile page (avatar/combat live in OasisAvatarSection).
const pageSrc = readFileSync(new URL('../../app/profile/page.jsx', import.meta.url), 'utf8');
const oasisSrc = readFileSync(new URL('../../components/profile/OasisAvatarSection.jsx', import.meta.url), 'utf8');
for (const sec of PROFILE_SECTIONS) {
  assert.ok(pageSrc.includes(`id="${sec.id}"`) || oasisSrc.includes(`id="${sec.id}"`), `missing anchor ${sec.id}`);
}
// Nothing from main /profile may be dropped from the page.
for (const keep of ['BackpackSection','MyCreations','ConnectMuseButton','MyCharacters','MyStorefront','FriendsPanel','Achievements','MyShelf','MyGreetingShelf','ReaderShelf','ForgedAvatarPicker','Photos &amp; videos','Name &amp; colours']) {
  assert.ok(pageSrc.includes(keep), `lost section ${keep}`);
}
assert.equal(PROFILE_WRAPS.length, 12);
assert.equal(new Set(PROFILE_WRAPS.map((w) => w.id)).size, 12);
console.log('unified profile tests pass');
