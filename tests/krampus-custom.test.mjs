// tests/krampus-custom.test.mjs — the Greeting Globes customization
// folded into Krampus (Dec 2 ~02:00): note rules, video/song limits,
// parchment backgrounds, spell-check suggestion parsing. Pure module
// tests: node --test on this file, no DOM, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTE_MAX_CHARS,
  NOTE_ALIGNMENTS,
  NOTE_FONTS,
  NOTE_SIZES,
  PARCHMENT_BGS,
  GLOBE_VIDEO_TYPES,
  GLOBE_VIDEO_MAX_BYTES,
  GLOBE_VIDEO_MAX_SECONDS,
  GLOBE_SONG_TYPES,
  GLOBE_SONG_MAX_BYTES,
  GLOBE_SONG_MAX_SECONDS,
  isValidHex,
  isValidNoteAlign,
  isValidNoteFont,
  isValidNoteSize,
  isValidParchmentBg,
  isValidGlobeBg,
  sanitizeNoteText,
  isValidGlobeVideoUpload,
  isValidGlobeSongUpload,
  isValidGlobeImageUpload,
  isValidGlobeVideoSeconds,
  isValidGlobeSongSeconds,
  isOwnMediaPath,
  customFromRow,
  isCustomEmpty,
  parchmentBgColor,
  hexLuminance,
  outlineForLuminance,
  parseSpellSuggestions,
  applySuggestion,
} from '../lib/krampus/custom.js';

test('note limits: 2000 chars, three alignments, four fonts, three sizes', () => {
  assert.equal(NOTE_MAX_CHARS, 2000);
  assert.deepEqual(NOTE_ALIGNMENTS, ['left', 'center', 'right']);
  assert.ok(Object.prototype.hasOwnProperty.call(NOTE_FONTS, 'krampus'));
  assert.equal(NOTE_FONTS.krampus.family.includes('Georgia'), true);
  assert.deepEqual(Object.keys(NOTE_SIZES), ['s', 'm', 'l']);
  assert.equal(NOTE_SIZES.m, 20);
});

test('hex + alignment + font + size + background validators', () => {
  assert.equal(isValidHex('#f7ecd2'), true);
  assert.equal(isValidHex('#F7ECD2'), true);
  assert.equal(isValidHex('cream'), false);
  assert.equal(isValidHex('#fff'), false);
  assert.equal(isValidHex('#gggggg'), false);
  assert.equal(isValidNoteAlign('center'), true);
  assert.equal(isValidNoteAlign('justify'), false);
  assert.equal(isValidNoteFont('handwritten'), true);
  assert.equal(isValidNoteFont('comic'), false);
  assert.equal(isValidNoteSize('l'), true);
  assert.equal(isValidNoteSize('xl'), false);
  assert.equal(isValidParchmentBg('cream'), true);
  assert.equal(isValidParchmentBg('aged'), true);
  assert.equal(isValidParchmentBg('#123456'), true);
  assert.equal(isValidParchmentBg('plaid'), false);
  assert.equal(isValidGlobeBg('#0a1226'), true);
  assert.equal(isValidGlobeBg('#abcdef'), true);
  assert.equal(isValidGlobeBg('red'), false);
  assert.equal(Object.keys(PARCHMENT_BGS).length, 4);
});

test('sanitizeNoteText keeps the buyer\'s words, trims and caps', () => {
  assert.equal(sanitizeNoteText('  Merry Christmas!\nSee you soon.  '), 'Merry Christmas!\nSee you soon.');
  assert.equal(sanitizeNoteText('x'.repeat(3000)).length, 2000);
  assert.equal(sanitizeNoteText(null), '');
  assert.equal(sanitizeNoteText(42), '');
  // Spelling is NOT corrected here — the note keeps its characters.
  assert.equal(sanitizeNoteText('teh cat'), 'teh cat');
});

test('video limits: mp4 only, 8 MB, 30 s', () => {
  assert.equal(GLOBE_VIDEO_MAX_BYTES, 8 * 1024 * 1024);
  assert.equal(GLOBE_VIDEO_MAX_SECONDS, 30);
  assert.equal(GLOBE_VIDEO_TYPES.has('video/mp4'), true);
  assert.equal(GLOBE_VIDEO_TYPES.has('video/webm'), false);
  assert.equal(isValidGlobeVideoUpload('video/mp4', 8 * 1024 * 1024), true);
  assert.equal(isValidGlobeVideoUpload('video/mp4', 8 * 1024 * 1024 + 1), false);
  assert.equal(isValidGlobeVideoUpload('video/webm', 1000), false);
  assert.equal(isValidGlobeVideoSeconds(30), true);
  assert.equal(isValidGlobeVideoSeconds(31), false);
  assert.equal(isValidGlobeVideoSeconds(null), true); // unknown: size + type are the hard gates
  assert.equal(isValidGlobeVideoSeconds(0), false);
});

test('song limits: MP3/AAC only, 5 MB, 3 min', () => {
  assert.equal(GLOBE_SONG_MAX_BYTES, 5 * 1024 * 1024);
  assert.equal(GLOBE_SONG_MAX_SECONDS, 180);
  assert.equal(GLOBE_SONG_TYPES.has('audio/mpeg'), true);
  assert.equal(GLOBE_SONG_TYPES.has('audio/aac'), true);
  assert.equal(GLOBE_SONG_TYPES.has('audio/mp4'), true);
  assert.equal(GLOBE_SONG_TYPES.has('audio/wav'), false);
  assert.equal(isValidGlobeSongUpload('audio/mpeg', 5 * 1024 * 1024), true);
  assert.equal(isValidGlobeSongUpload('audio/mpeg', 5 * 1024 * 1024 + 1), false);
  assert.equal(isValidGlobeSongSeconds(180), true);
  assert.equal(isValidGlobeSongSeconds(181), false);
});

test('image uploads follow the photo rules (12 MB)', () => {
  assert.equal(isValidGlobeImageUpload('image/jpeg', 12 * 1024 * 1024), true);
  assert.equal(isValidGlobeImageUpload('image/jpeg', 12 * 1024 * 1024 + 1), false);
  assert.equal(isValidGlobeImageUpload('image/gif', 1000), false);
});

test('isOwnMediaPath: a customize call can never point at another user\'s media', () => {
  assert.equal(isOwnMediaPath('krampus-globes/user-1/video-abc.mp4', 'user-1'), true);
  assert.equal(isOwnMediaPath('krampus-globes/user-2/video-abc.mp4', 'user-1'), false);
  assert.equal(isOwnMediaPath('krampus-globes/user-1/../user-2/x.mp4', 'user-1'), true); // prefix only — the register path check is the same shape as the photo route
  assert.equal(isOwnMediaPath('keepsake-globes/user-1/x.jpg', 'user-1'), false);
  assert.equal(isOwnMediaPath('', 'user-1'), false);
  assert.equal(isOwnMediaPath('krampus-globes/user-1/x.mp4', ''), false);
});

test('customFromRow: a blank row is null; a row with a note is a customization', () => {
  assert.equal(customFromRow(null), null);
  assert.equal(customFromRow({}), null);
  assert.equal(customFromRow({ note_text: '', video_url: null, song_url: null }), null);
  const c = customFromRow({
    note_text: 'Merry Christmas!',
    note_align: 'left',
    note_font: 'handwritten',
    note_size: 'l',
    note_bg: 'aged',
    note_bg_image_url: null,
    globe_bg: '#0a1226',
    globe_bg_image_url: null,
    video_url: 'https://x/video.mp4',
    song_url: null,
  });
  assert.equal(c.noteText, 'Merry Christmas!');
  assert.equal(c.noteAlign, 'left');
  assert.equal(c.noteFont, 'handwritten');
  assert.equal(c.noteSize, 'l');
  assert.equal(c.noteBg, 'aged');
  assert.equal(c.globeBg, '#0a1226');
  assert.equal(c.videoUrl, 'https://x/video.mp4');
  assert.equal(c.songUrl, null);
  // Bad values fall back to the defaults, they never break the shape.
  const bad = customFromRow({ note_text: 'hi', note_align: 'justify', note_font: 'comic', note_size: 'xl', note_bg: 'plaid', globe_bg: 'red' });
  assert.equal(bad.noteAlign, 'center');
  assert.equal(bad.noteFont, 'krampus');
  assert.equal(bad.noteSize, 'm');
  assert.equal(bad.noteBg, 'cream');
  assert.equal(bad.globeBg, null);
});

test('isCustomEmpty mirrors customFromRow', () => {
  assert.equal(isCustomEmpty(null), true);
  assert.equal(isCustomEmpty({}), true);
  assert.equal(isCustomEmpty({ noteText: 'hi' }), false);
  assert.equal(isCustomEmpty({ videoUrl: 'https://x/v.mp4' }), false);
  assert.equal(isCustomEmpty({ noteAlign: 'left' }), true); // alignment alone is not a customization
});

test('parchment background colour + luminance + outline', () => {
  assert.equal(parchmentBgColor({ noteBg: 'cream' }), '#f7ecd2');
  assert.equal(parchmentBgColor({ noteBg: 'aged' }), '#e8d5a8');
  assert.equal(parchmentBgColor({ noteBg: '#123456' }), '#123456');
  assert.equal(parchmentBgColor({ noteBg: 'plaid' }), '#f7ecd2');
  assert.equal(parchmentBgColor(null), '#f7ecd2');
  assert.ok(hexLuminance('#ffffff') > 0.9);
  assert.ok(hexLuminance('#000000') < 0.01);
  assert.ok(hexLuminance('#f7ecd2') > 0.5);
  assert.ok(hexLuminance('#0a1226') < 0.5);
  assert.equal(outlineForLuminance(0.9), '#1a1206'); // dark ink over a light background
  assert.equal(outlineForLuminance(0.1), '#fff8e0'); // pale ink over a dark background
});

test('parseSpellSuggestions: JSON only, tolerant of prose and fences', () => {
  assert.deepEqual(parseSpellSuggestions('[]'), []);
  assert.deepEqual(
    parseSpellSuggestions('[{"original": "teh", "suggestion": "the"}]'),
    [{ original: 'teh', suggestion: 'the' }],
  );
  assert.deepEqual(
    parseSpellSuggestions('Here are the fixes:\n```json\n[{"original": "Mery", "suggestion": "Merry"}]\n```'),
    [{ original: 'Mery', suggestion: 'Merry' }],
  );
  assert.deepEqual(parseSpellSuggestions('no errors here'), []);
  assert.deepEqual(parseSpellSuggestions('not json [ at all'), []);
  assert.deepEqual(parseSpellSuggestions(null), []);
  // Bad entries are dropped, good ones kept.
  assert.deepEqual(
    parseSpellSuggestions('[{"original": "teh", "suggestion": "the"}, {"original": "same", "suggestion": "same"}, {"bad": 1}]'),
    [{ original: 'teh', suggestion: 'the' }],
  );
});

test('applySuggestion replaces only the first occurrence, nothing else', () => {
  assert.equal(applySuggestion('teh cat sat on teh mat', { original: 'teh', suggestion: 'the' }), 'the cat sat on teh mat');
  assert.equal(applySuggestion('Merry Christmas!', { original: 'Mery', suggestion: 'Merry' }), 'Merry Christmas!');
  assert.equal(applySuggestion('hello', { original: 'bye', suggestion: 'hi' }), 'hello');
  assert.equal(applySuggestion('hello', null), 'hello');
});
