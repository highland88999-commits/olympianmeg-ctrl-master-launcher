// /music listing + frost + orbs (Dec 4, 2026 — Merlin's ruling):
// a service that is not available is REMOVED from the listing entirely
// (not "Coming soon", not "not available"); the frost photo blends
// transparently behind the UI; every service orb wears its company's
// logo on the house orb.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { TEXTURE_DATABASE, textureById } from '../lib/textures/catalog.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(ROOT, '..', 'app', 'music', 'page.jsx'), 'utf8');

const servicesAt = src.indexOf('const SERVICES = [');
const servicesEnd = src.indexOf('];', servicesAt);
const services = src.slice(servicesAt, servicesEnd);

const KEPT = ['spotify', 'apple', 'ytmusic', 'soundcloud', 'youtube', 'drive', 'dropbox'];
const REMOVED = ['amazon', 'onedrive'];

function webpSize(buf) {
  assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', 'webp starts RIFF');
  assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', 'webp magic');
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'VP8 ', 'lossy VP8 chunk');
  const w = buf.readUInt16LE(26) & 0x3fff;
  const h = buf.readUInt16LE(28) & 0x3fff;
  return [w, h];
}

test('listing: exactly the 7 available services, nothing else', () => {
  for (const key of KEPT) {
    assert.ok(services.includes(`key: '${key}'`), `${key} stays listed`);
  }
  for (const key of REMOVED) {
    assert.ok(!services.includes(`key: '${key}'`), `${key} is gone from the listing`);
  }
  assert.equal((services.match(/key: '/g) || []).length, 7, '7 service rows, no more');
});

test('listing: no "Coming soon" anywhere in /music now', () => {
  assert.ok(!src.includes('Coming soon'), 'the Dec 4 ruling: unavailable services are removed, not labelled');
  assert.ok(!services.includes('Coming soon'), 'no Coming soon in the service rows');
});

test('listing: OneDrive is gone from every user-facing picker', () => {
  assert.ok(!src.includes("['drive', 'onedrive', 'dropbox']"), 'drive-search picker drops OneDrive');
  assert.ok(!src.includes("['onedrive', 'OneDrive', 'ONE'"), 'upload-destination picker drops OneDrive');
  assert.ok(!src.includes('connect Google Drive, OneDrive, or Dropbox'), 'no-drive note drops OneDrive');
  assert.ok(!src.includes("if (key === 'onedrive') return connectOneDrive();"), 'connectService drops the OneDrive branch');
  assert.ok(!src.includes("'onedrive', 'dropbox', 'ytmusic'"), 'connectable list drops OneDrive');
  assert.ok(!src.includes('Amazon Music has no search — import your lists above.'), 'discovery drops the Amazon section (the code comment still records why it is not listed)');
  assert.ok(!src.includes('Apple Music playlists can&apos;t be added this way yet — Coming soon.'), 'service-playlists note drops Coming soon');
});

test('listing: Apple keeps the honest cost note, SoundCloud keeps full playback', () => {
  assert.ok(src.includes('appleUpgradeNote()'), 'Apple row still carries the verified cost note ($11.99 + $99/yr)');
  assert.ok(services.includes("note: 'Songs play in full, no sign-in.'"), 'SoundCloud note is honest, no Coming soon');
  assert.ok(readFileSync(join(ROOT, '..', 'lib', 'music', 'paid-plans.js'), 'utf8').includes('30-second previews play without them'), 'Apple note (paid-plans) still says previews play now');
});

test('listing: YouTube Music + Google Drive stay listed (sign-in fix in flight)', () => {
  assert.ok(services.includes("key: 'ytmusic'"), 'YouTube Music stays listed — temporarily broken, fix in flight');
  assert.ok(services.includes("key: 'drive'"), 'Google Drive stays listed — temporarily broken, fix in flight');
});

test('frost: blend layer exists behind the UI, video background kept', () => {
  assert.ok(src.includes('className="mu-frost"'), 'frost layer rendered');
  assert.ok(src.includes('.mu-frost{position:fixed;inset:0;z-index:0;'), 'frost is a fixed full-page layer under the content');
  assert.ok(src.includes('opacity:.12'), 'frost is subtle (12%)');
  assert.ok(src.includes('mix-blend-mode:screen'), 'frost blends as screen, not an opaque sheet');
  assert.ok(src.includes('/videos/music/music-bg.mp4'), 'video background kept — frost is a UI blend, not a replacement');
  assert.ok(src.includes('/textures/fortress/frost-floor-walls.jpg'), 'frost reuses the existing frost photo, no new file');
});

test('frost: near-solid surfaces keep a dark fill so words stay readable', () => {
  // The onboarding card, the player and the category slider each keep a
  // dark tint (~86–88%) over the frost — the frost shows through the
  // fill, the words still sit on dark.
  assert.ok(src.includes('.mu-onboardCard{background:linear-gradient(rgba(10,16,48,.86),rgba(10,16,48,.86)),url(/textures/fortress/frost-floor-walls.jpg)'), 'onboarding card: dark tint + frost');
  assert.ok(src.includes('.mu-player{'), 'player rule exists');
  assert.ok(src.includes('linear-gradient(rgba(17,17,16,.88),rgba(17,17,16,.88)),url(/textures/fortress/frost-floor-walls.jpg)'), 'player: dark tint + frost');
  assert.ok(src.includes('linear-gradient(rgba(10,16,48,.88),rgba(10,16,48,.88)),url(/textures/fortress/frost-floor-walls.jpg)'), 'category slider: dark tint + frost');
  assert.ok(src.includes('.mu-onboard{position:fixed;inset:0;background:rgba(5,8,24,.94);'), 'onboarding backdrop stays solid');
});

test('frost: catalog reuses the existing entry (no new entry from this round)', () => {
  // The listing round adds NO catalog entry of its own — it only extends
  // the frost entry's use line. The count is 28 in the Blade Runner +
  // drones union (the streaming-drones round added
  // streaming-drones-gold-streaks as entry 27, the Sentinels round
  // added the emblem entry as entry 28); what this test pins is
  // that the frost entry itself is unchanged apart from its use line.
  // (Count moved 28 -> 203 when the Blade Runner texture round added
  // its 175 photo textures, then 203 -> 209 when ADDITION 26 added the
  // 6 generated ruin textures, then 209 -> 249 when the Blade Runner
  // interiors round registered the 40 shared-kit graphics; the frost
  // entry itself did not change.)
  assert.equal(TEXTURE_DATABASE.length, 249, 'Blade Runner + drones union 28 + texture round 181 + interiors kit 40');

  const frost = textureById('fortress-frost-floor-walls');
  assert.ok(frost, 'frost entry exists');
  assert.equal(frost.file, '/textures/fortress/frost-floor-walls.jpg', 'same file');
  assert.ok(frost.use.includes('/music'), 'use line records the /music home');
  assert.ok(existsSync(join(ROOT, '..', 'public', 'textures', 'fortress', 'frost-floor-walls.jpg')), 'frost file is in the tree');
});

test('orbs: every kept service has a real graphic file wired', () => {
  const artAt = src.indexOf('const SERVICE_ORB_ART = {');
  assert.ok(artAt > -1, 'SERVICE_ORB_ART map exists');
  const artEnd = src.indexOf('};', artAt);
  const art = src.slice(artAt, artEnd);
  for (const key of KEPT) {
    const m = art.match(new RegExp(`${key}: '(/images/music/orbs/${key}\\.webp)'`));
    assert.ok(m, `${key} has an orb art path in the map`);
    const file = join(ROOT, '..', 'public', m[1]);
    assert.ok(existsSync(file), `${key} orb file exists on disk: ${m[1]}`);
    const buf = readFileSync(file);
    assert.ok(buf.length > 1000, `${key} orb file is not a stub (${buf.length} B)`);
    assert.deepEqual(webpSize(buf), [256, 256], `${key} orb is 256x256`);
  }
  for (const key of REMOVED) {
    assert.ok(!art.includes(`${key}:`), `${key} gets no orb face — it is not listed`);
  }
});

test('orbs: the service faces are actually wired where services stand', () => {
  assert.ok(src.includes('art={SERVICE_ORB_ART[s.key]}'), 'service rows wear their faces');
  assert.ok(src.includes('art={SERVICE_ORB_ART.spotify}'), 'Spotify faces wired');
  assert.ok(src.includes('art={SERVICE_ORB_ART.youtube}'), 'YouTube faces wired');
  assert.ok(src.includes('art={SERVICE_ORB_ART.ytmusic}'), 'YouTube Music faces wired');
  assert.ok(src.includes('art={SERVICE_ORB_ART[d]}'), 'drive-search orbs wear their faces');
  assert.ok(src.includes("art={value === 'bucket' ? undefined : SERVICE_ORB_ART[value]}"), 'upload destinations wear their faces (bucket keeps its glyph)');
  assert.ok(!src.includes('ariaLabel={`Connect ${s.name}`}><span'), 'service connect orbs no longer show the generic link glyph');
});
