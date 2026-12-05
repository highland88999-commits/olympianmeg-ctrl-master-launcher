// /music SIMPLIFICATION round (Merlin, Dec 4, 2026 — the 7-year-old bar).
// The music program must be simple enough that a 7-year-old can understand
// it: the first screen is your songs + play; everything else is one tap
// away on a horizontal category slider made of orb buttons, and the power
// tools live behind one "More" place. Static guards on app/music/page.jsx.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');

test('slider: a horizontal category slider made of orb buttons sits at the top', () => {
  assert.ok(src.includes('<nav className="mu-catSlider" aria-label="Music categories">'), 'slider nav exists');
  assert.ok(src.includes('.mu-catSlider{position:sticky;top:0;'), 'slider is pinned at the top');
  assert.ok(src.includes('overflow-x:auto'), 'slider scrolls horizontally');
  for (const [key, label] of [['songs', 'Songs'], ['playlists', 'Playlists'], ['services', 'Services'], ['drive', 'Drive'], ['search', 'Search'], ['more', 'More']]) {
    assert.ok(src.includes(`['${key}', '${label}'`), `slider has the ${label} orb`);
  }
  assert.ok(src.includes('onClick={() => jumpToCategory(key)}'), 'each slider orb jumps to its category');
  assert.ok(src.includes('<OrbButton size={56}'), 'slider orbs are plain circle orbs (56px, OrbButton)');
  assert.ok(src.includes('<span className="mu-orbCaption">{label}</span>'), 'full category name in the caption');
});

test('slider: every orb jumps to the right place', () => {
  assert.ok(src.includes(`key === 'songs' ? 'mu-songs'`), 'Songs jumps to the song list');
  assert.ok(src.includes(`key === 'playlists' ? 'mu-service-playlists'`), 'Playlists jumps to Service playlists');
  assert.ok(src.includes(`if (key === 'services') { setShowOnboarding(true); return; }`), 'Services opens the Connections sheet');
  assert.ok(src.includes(`key === 'drive' ? 'mu-drive-search'`), 'Drive jumps to the drive search');
  assert.ok(src.includes(`key === 'search' ? 'mu-search'`), 'Search jumps to the Search section');
  assert.ok(src.includes(`searchInputRef.current?.focus({ preventScroll: true })`), 'Search also focuses the search box');
  assert.ok(src.includes(`: 'mu-more'`), 'More jumps to the More section');
  assert.ok(src.includes('id="mu-songs"'), 'song list has the mu-songs anchor');
  assert.ok(src.includes('id="mu-search"'), 'search section has the mu-search anchor');
  assert.ok(src.includes('id="mu-more"'), 'More section has the mu-more anchor');
  assert.ok(src.includes('scroll-margin-top:118px'), 'jump targets clear the sticky slider');
});

test('first screen: songs + play come first, before the power sections', () => {
  // JSX markers only — the CSS rules for these classes sit at the top of the file.
  const order = ['<nav className="mu-catSlider"', '<div className="mu-searchBar">', 'id="mu-songs"', 'id="mu-service-playlists"', 'id="mu-drive-search"', 'id="mu-search"', 'id="mu-more"'];
  let prev = -1;
  for (const marker of order) {
    const at = src.indexOf(marker);
    assert.ok(at > prev, `${marker} comes after the previous section (first screen order)`);
    prev = at;
  }
  // The player is still at the bottom with its dock clearance (pinned by
  // music-library too; re-asserted here because the first screen is the point).
  assert.ok(src.includes('aria-label="Music player"'), 'player renders');
  // A track row still plays on one tap.
  assert.ok(src.includes('onClick={() => playTrackById(t.id)}'), 'tap a track to play it');
});

test('More holds the power tools — and only More does', () => {
  const moreAt = src.indexOf('id="mu-more"');
  assert.ok(moreAt > 0, 'More section exists');
  const afterMore = src.slice(moreAt);
  for (const marker of ['mu-pipeline', 'mu-orbRowWrap', 'ariaLabel="Export list"', 'ariaLabel="Install app"', 'mu-queueSection', 'mu-how']) {
    assert.ok(afterMore.includes(marker), `${marker} lives inside More`);
  }
  const beforeMore = src.slice(0, moreAt);
  assert.ok(!beforeMore.includes('<section className="mu-queueSection"'), 'queue is not on the first screen');
  assert.ok(!beforeMore.includes('<div className="mu-how">'), 'how-to is not on the first screen');
  assert.ok(!beforeMore.includes('ariaLabel="Export list"'), 'Export is not on the first screen');
  assert.ok(!beforeMore.includes('ariaLabel="Install app"'), 'Install app is not on the first screen');
});

test('header: one short line, one count — no wall of copy on the first screen', () => {
  assert.ok(src.includes('All your songs, in one place. Tap one to play.'), 'header says what to do in one line');
  assert.ok(!src.includes('<p className="mu-sub">One place for all your music'), 'the long sales paragraph is gone');
  assert.ok(!src.includes('ready offline</span>'), 'offline/queue/online status chips are gone from the header');
  assert.ok(src.includes(`<b>{tracks.length}</b> song{tracks.length === 1 ? '' : 's'}`), 'header keeps just the song count');
});

test('onboarding: plain words a 7-year-old can follow, honesty kept', () => {
  // Jargon check is scoped to the user-facing service rows (the file's code
  // comments + the musickit import still name the SDKs — a child never sees those).
  const servicesAt = src.indexOf('const SERVICES = [');
  const servicesEnd = src.indexOf('];', servicesAt);
  const services = src.slice(servicesAt, servicesEnd);
  assert.ok(!services.includes('Web Playback SDK'), 'no SDK jargon in the rows');
  assert.ok(!services.includes('MusicKit'), 'no MusicKit jargon in the rows');
  assert.ok(!services.includes('token carries'), 'no token/scope jargon in the rows');
  assert.ok(!services.includes('scopes are already set'), 'no scopes jargon in the rows');
  assert.ok(src.includes('Pick the music you use. Each one is your choice — skip the rest.'), 'onboarding intro is plain');
  assert.ok(!src.includes('Coming soon'), 'no "Coming soon" anywhere in /music now (Dec 4 ruling: unavailable services are removed, not labelled)');
  assert.ok(src.includes('$11.99'), 'Apple Music price still stated');
  assert.ok(src.includes('appleUpgradeNote()'), 'Apple row still carries the verified cost note (which renders the $99 Developer price from paid-plans)');
  assert.ok(readFileSync(new URL('../lib/music/paid-plans.js', import.meta.url), 'utf8').includes('amount: 99'), 'Apple Developer $99 still in the price table');
  assert.ok(!services.includes("key: 'amazon'"), 'Amazon is gone from the listing (no playback API, no search, no import path)');
  assert.ok(!services.includes("key: 'onedrive'"), 'OneDrive is gone from the listing (closed on his word)');
});

test('onboarding: the sheet is solid — the library cannot bleed through it', () => {
  assert.ok(src.includes('.mu-onboard{position:fixed;inset:0;background:rgba(5,8,24,.94);'), 'sheet backdrop is solid');
  assert.ok(src.includes('.mu-onboardCard{background:linear-gradient(rgba(10,16,48,.86),rgba(10,16,48,.86)),url(/textures/fortress/frost-floor-walls.jpg) center/cover;'), 'sheet card keeps its dark fill with the frost blended in');
});

test('kept: background, minimizable player, scopes fix, service playlists', () => {
  assert.ok(src.includes('/videos/music/music-bg.mp4'), 'video background kept');
  assert.ok(src.includes('mu-minimized'), 'minimizable player kept');
  assert.ok(src.includes('buildGoogleSignInOptions({ scopes: YOUTUBE_SCOPES'), 'YouTube flow requests only its own scope');
  assert.ok(src.includes('buildGoogleSignInOptions({ scopes: DRIVE_SCOPES'), 'Drive flow requests only its own scope');
  assert.ok(src.includes('id="mu-service-playlists"'), 'service playlists kept');
  assert.ok(src.includes('addServicePlaylist'), 'playlist add flow kept');
});

test('player artwork: artworkFor returns the data-URI string the engine expects, not an array', () => {
  // The engine's contract (lib/music/playback.js) is artworkFor: (track) =>
  // string | null (data URI) — it wraps the string as [{ src: artwork }].
  // The page once returned [{ src, sizes, type }] itself, so src became
  // the array, Media Session fetched "[object Object]" and the page
  // logged a 404 on every track played. A string keeps the lock-screen
  // art working and the requests clean.
  assert.ok(src.includes('artworkFor: (track) => artworkDataUri(track),'), 'artworkFor returns the data-URI string');
  assert.ok(!src.includes('artworkFor: (track) => [{ src: artworkDataUri(track)'), 'artworkFor does not return an array');
});

test('idle fold: the player starts folded while nothing plays, and lifts when a track starts', () => {
  // The full player is sticky-bottom and 304 px tall — unfolded while
  // idle it covers the song rows on the first screen. Folded, the rows
  // show and the slim bar still says "Nothing playing — pick a track".
  assert.ok(src.includes('const idleFoldedRef = useRef(false);'), 'idle-fold flag exists');
  assert.ok(src.includes("else if (savedFold === null) { setPlayerMinimized(true); idleFoldedRef.current = true; }"), 'no saved fold preference starts folded while idle');
  assert.ok(src.includes("if (currentId && idleFoldedRef.current) {"), 'a track starting lifts the idle fold');
  assert.ok(src.includes('idleFoldedRef.current = false;\n    const next = !playerMinimized;'), 'the minimize orb clears the idle flag — a user fold never auto-lifts');
  assert.ok(src.includes("if (savedFold === '1') setPlayerMinimized(true);"), 'a saved user fold is still respected');
});
