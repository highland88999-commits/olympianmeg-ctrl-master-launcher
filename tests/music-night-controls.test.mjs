// tests/music-night-controls.test.mjs — /music controls wear /night's graphics
// (Merlin, Dec 5 2026: "Put our play pause button graphic from /night on the
// play/pause buttons? Same for next graphic, etc. whatever applies here").
//
// /night is the Night concourse tile — the Shadow Realm race at /shadow-realm.
// Its button graphics are the TRON set in public/images/shadow-realm/ui/,
// registered per function in components/world/OrbButton.jsx (ORB_FUNCTIONS).
// /music reuses those faces BY REFERENCE through OrbButton's `fn` prop —
// no files duplicated, no new media.
//
// What this pins:
//  1. The play/pause orbs (mini-player + expanded player) wear /night's
//     pause face while playing — the exact file /night's ride control wears
//     (glyphFace('tron-pause') in app/shadow-realm/page.jsx) — and keep the
//     plain ▶ text while paused, because /night has NO play graphic
//     (it shows ▶ itself when held).
//  2. Previous / Next wear the registry's PREV / NEXT faces (tron-tour-prev /
//     tron-tour-next) — generic chevrons, the only next/previous graphics
//     in /night's set, worn by nothing else today.
//  3. Minimize / Show-full-player wear the registry's MINIMIZE / EXPAND faces.
//  4. Every other /music control is untouched: no /night counterpart exists
//     for Stop, Shuffle, Repeat, ±10s, Mute, the ▶ play buttons, or the
//     category orbs (Songs/Playlists/Services/Drive/Search/More) — the
//     category orbs keep their plain glyphs and get no graphic in this round.
//  5. No new graphic files: /music references /night art only through `fn`.
//
// Run: node --test tests/music-night-controls.test.mjs (from the repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const musicSrc = readFileSync(join(ROOT, 'app', 'music', 'page.jsx'), 'utf8');
const orbSrc = readFileSync(join(ROOT, 'components', 'world', 'OrbButton.jsx'), 'utf8');
const nightSrc = readFileSync(join(ROOT, 'app', 'shadow-realm', 'page.jsx'), 'utf8');
const UI_DIR = join(ROOT, 'public', 'images', 'shadow-realm', 'ui');

// The registry entry for a function key: `key: { label: '...', art: '...' }`.
function registryArt(fn) {
  const m = orbSrc.match(new RegExp(`^  '?${fn}'?: \\{ label: '([^']+)', art: '([^']+)' \\}`, 'm'));
  assert.ok(m, `ORB_FUNCTIONS has a '${fn}' entry`);
  return { label: m[1], art: m[2] };
}

function assertWebp(relPath) {
  const full = join(ROOT, 'public', relPath);
  assert.ok(existsSync(full), `${relPath} exists on disk`);
  const buf = readFileSync(full);
  assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', `${relPath} is a webp (RIFF)`);
  assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', `${relPath} is a webp (WEBP)`);
  return buf.length;
}

test('night pause face: the registry maps pause to /night\'s tron-pause.webp', () => {
  const { label, art } = registryArt('pause');
  assert.equal(label, 'HOLD');
  assert.equal(art, '/images/shadow-realm/ui/tron-pause.webp');
  assertWebp(art.slice(1));
});

test('night pause face: /night\'s own ride control wears that same file', () => {
  assert.ok(
    nightSrc.includes("glyphFace('tron-pause', '❚❚')"),
    'shadow-realm ride pause button wears glyphFace(tron-pause)',
  );
  assert.ok(nightSrc.includes("['tron-pause', 'HOLD']"), 'tron-pause is in /night\'s CONTROLS legend');
});

test('night has no play graphic: no tron-play file exists anywhere in the set', () => {
  const files = readdirSync(UI_DIR);
  assert.ok(!files.some((f) => f.includes('play')), 'no *play* graphic in /night\'s set');
});

test('mini-player play/pause wears the pause face while playing, ▶ while paused', () => {
  assert.ok(
    musicSrc.includes(`ariaLabel={playing ? 'Pause' : 'Play'} onClick={togglePlay} fn={playing ? 'pause' : undefined}>{playing ? null : <span style={{ fontSize: 16 }}>▶</span>}`),
    'mini-player play/pause: fn=pause when playing, ▶ text when paused',
  );
});

test('expanded play/pause wears the pause face while playing, ▶ while paused', () => {
  assert.ok(
    musicSrc.includes(`ariaLabel="Play or pause" onClick={togglePlay} fn={playing ? 'pause' : undefined}>{playing ? null : <span style={{ fontSize: 24 }}>▶</span>}`),
    'expanded play/pause: fn=pause when playing, ▶ text when paused',
  );
});

test('previous / next wear the registry PREV / NEXT faces', () => {
  const prev = registryArt('tour-prev');
  const next = registryArt('tour-next');
  assert.equal(prev.label, 'PREV');
  assert.equal(prev.art, '/images/shadow-realm/ui/tron-tour-prev.webp');
  assert.equal(next.label, 'NEXT');
  assert.equal(next.art, '/images/shadow-realm/ui/tron-tour-next.webp');
  assertWebp(prev.art.slice(1));
  assertWebp(next.art.slice(1));
  assert.ok(
    musicSrc.includes('ariaLabel="Previous track" onClick={stepBack} fn="tour-prev"'),
    'Previous track orb wears fn="tour-prev"',
  );
  assert.ok(
    musicSrc.includes('ariaLabel="Next track" onClick={() => stepForward(false)} fn="tour-next"'),
    'Next track orb wears fn="tour-next"',
  );
});

test('next/prev are the only next/previous graphics in /night\'s set', () => {
  const files = readdirSync(UI_DIR).filter((f) => f.includes('next') || f.includes('prev'));
  assert.deepEqual(files.sort(), ['tron-tour-next.webp', 'tron-tour-prev.webp']);
});

test('minimize / show-full-player wear the registry MINIMIZE / EXPAND faces', () => {
  const min = registryArt('minimize');
  const exp = registryArt('expand');
  assert.equal(min.label, 'MIN');
  assert.equal(min.art, '/images/shadow-realm/ui/tron-minimize.webp');
  assert.equal(exp.label, 'EXPAND');
  assert.equal(exp.art, '/images/shadow-realm/ui/tron-expand.webp');
  assertWebp(min.art.slice(1));
  assertWebp(exp.art.slice(1));
  assert.ok(
    musicSrc.includes('ariaLabel="Minimize player" onClick={togglePlayerMinimized} fn="minimize"'),
    'Minimize player orb wears fn="minimize"',
  );
  assert.ok(
    musicSrc.includes('ariaLabel="Show full player" onClick={togglePlayerMinimized} fn="expand"'),
    'Show full player orb wears fn="expand"',
  );
});

test('no new graphics: /music references /night art only through fn=, never a path', () => {
  assert.ok(!musicSrc.includes('/images/shadow-realm/ui/'), '/music has no literal /night art path');
  assert.ok(!musicSrc.includes('tron-pause'), '/music has no literal tron-pause reference');
  assert.ok(!musicSrc.includes('tron-tour-'), '/music has no literal tron-tour reference');
});

test('untouched: stop, shuffle, repeat, ±10s and mute keep their plain faces', () => {
  assert.ok(musicSrc.includes(`ariaLabel="Stop" onClick={() => {`), 'Stop orb still present');
  assert.ok(musicSrc.includes(`<span style={{ fontSize: 16 }}>⏹</span>`), 'Stop still wears ⏹');
  assert.ok(musicSrc.includes(`ariaLabel="Shuffle" onClick={() => { setShuffle`), 'Shuffle orb still present');
  assert.ok(musicSrc.includes(`<span style={{ fontSize: 17 }}>🔀</span>`), 'Shuffle still wears 🔀');
  assert.ok(musicSrc.includes(`{repeatMode === 'one' ? '🔂' : '🔁'}`), 'Repeat still wears 🔂/🔁');
  assert.ok(musicSrc.includes(`ariaLabel="Back 10 seconds"`), 'Back 10s orb still present');
  assert.ok(musicSrc.includes(`ariaLabel="Forward 10 seconds"`), 'Forward 10s orb still present');
  assert.ok(musicSrc.includes(`{muted || volume === 0 ? '🔇' : volume < 50 ? '🔉' : '🔊'}`), 'Mute still wears 🔊/🔉/🔇');
});

test('untouched: every ▶ play button stays ▶ (no /night play graphic exists)', () => {
  const playOrbs = (musicSrc.match(/ariaLabel="Play" onClick/g) || []).length;
  assert.ok(playOrbs >= 1, 'track-row Play orb still present');
  assert.ok(musicSrc.includes(`<span style={{ fontSize: 14 }}>▶</span>`), 'track-row Play still wears ▶');
  assert.ok(musicSrc.includes(`<span style={{ fontSize: 16 }}>▶</span><OrbLabel>PLAY</OrbLabel>`), 'Play all still wears ▶');
});

test('untouched: category orbs keep plain glyphs and no graphic (inventory only)', () => {
  for (const [key, glyph, short] of [
    ['songs', '♪', 'SONGS'],
    ['playlists', '♫', 'LISTS'],
    ['services', '🔗', 'LINK'],
    ['drive', '☁', 'DRIVE'],
    ['search', '🔎', 'FIND'],
    ['more', '⋯', 'MORE'],
  ]) {
    assert.ok(musicSrc.includes(`['${key}',`), `category '${key}' still listed`);
    assert.ok(musicSrc.includes(`'${glyph}', '${short}'`), `category '${key}' still wears ${glyph} ${short}`);
  }
  const catAt = musicSrc.indexOf('<nav className="mu-catSlider"');
  const catEnd = musicSrc.indexOf('</nav>', catAt);
  const catBlock = musicSrc.slice(catAt, catEnd);
  assert.ok(!catBlock.includes('fn='), 'no category orb wears an fn= face');
  assert.ok(!catBlock.includes('art='), 'no category orb wears an art= face');
});

test('orbs stay plain circles: sizes and handlers unchanged on all six changed orbs', () => {
  for (const frag of [
    '<OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel={playing ? \'Pause\' : \'Play\'} onClick={togglePlay}',
    '<OrbButton size={72} accent="#e94e1b" bg="transparent" ariaLabel="Play or pause" onClick={togglePlay}',
    '<OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Previous track" onClick={stepBack}',
    '<OrbButton size={56} accent="#e94e1b" bg="transparent" ariaLabel="Next track" onClick={() => stepForward(false)}',
    '<OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel="Minimize player" onClick={togglePlayerMinimized}',
    '<OrbButton size={44} accent="#e94e1b" bg="transparent" ariaLabel="Show full player" onClick={togglePlayerMinimized}',
  ]) {
    assert.ok(musicSrc.includes(frag), `unchanged size/handler: ${frag.slice(0, 60)}…`);
  }
});
