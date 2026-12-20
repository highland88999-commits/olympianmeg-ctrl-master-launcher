// tests/sound-recordings.test.mjs — SOUND STUDIO true recordings.
// Every downloadable file must be a real recording with a redistributable
// licence (public domain / CC0 / CC BY / CC BY-SA — never NC/ND), a
// recordist and a source link, and the audio files must exist on disk.
// Missing/silent species get no file. The page must not synthesize.
// Run: node tests/sound-recordings.test.mjs (from repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { SOUND_RECORDINGS, downloadableRecordings } from '../lib/sound/recordings.js';
import { SOUND_STUDIO_WRAPS } from '../lib/sound/wraps.js';

const ALLOWED = [/public domain/i, /^CC0/, /^CC BY(?!-NC|-ND)/];

test('every recording licence allows redistribution and trimming', () => {
  for (const r of downloadableRecordings()) {
    assert.ok(!/NC|ND/.test(r.license), `${r.id} licence ${r.license} must not be NC/ND`);
    assert.ok(ALLOWED.some((re) => re.test(r.license)), `${r.id} licence ${r.license}`);
    assert.ok(r.recordist && r.recordist.length > 1, `${r.id} recordist`);
    assert.ok(/^https:\/\//.test(r.sourceUrl), `${r.id} source url`);
    assert.ok(/^https:\/\//.test(r.licenseUrl), `${r.id} licence url`);
  }
});

test('audio files exist, decode-sized, mp3 + wav', () => {
  const rows = downloadableRecordings();
  assert.ok(rows.length >= 20, `expected 20+ true recordings, got ${rows.length}`);
  for (const r of rows) {
    for (const key of ['mp3', 'wav']) {
      const path = `public${r[key]}`;
      assert.ok(existsSync(path), `${path} exists`);
      assert.ok(statSync(path).size > 10000, `${path} not empty`);
    }
    const head = readFileSync(`public${r.wav}`).subarray(0, 4).toString();
    assert.equal(head, 'RIFF', `${r.id} wav header`);
    assert.ok(r.duration > 1 && r.duration <= 25, `${r.id} duration ${r.duration}`);
  }
});

test('missing and silent species have no file, said plainly', () => {
  const oak = SOUND_RECORDINGS.find((r) => r.id === 'quercus-robur');
  assert.ok(oak.silent && !oak.mp3);
  for (const r of SOUND_RECORDINGS.filter((x) => x.missing)) {
    assert.ok(!r.mp3 && !r.wav, `${r.id} no file`);
    assert.match(r.note, /No true recording/);
  }
});

test('sound studio page plays recordings, never synthesizes', () => {
  const page = readFileSync('app/sound-studio/page.jsx', 'utf8');
  assert.ok(!/OfflineAudioContext|renderProfileToWav|createSoundEngine|seed-profiles/.test(page));
  assert.match(page, /True sounds only/);
  assert.match(page, /recordist|Recorded by/);
});

test('wrap registry has 12 surfaces with planned paths', () => {
  assert.equal(SOUND_STUDIO_WRAPS.length, 12);
  for (const w of SOUND_STUDIO_WRAPS) {
    assert.match(w.planned_path, /^public\/textures\/sound-studio\/.+\.jpg$/);
    assert.ok(w.prompt && !/magenta/i.test(w.prompt));
  }
});
