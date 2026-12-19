import { test } from "node:test";
import assert from "node:assert/strict";
import {
  encodeNoteShare, decodeNoteShare, shareUrl, noteFromHash,
  noteTitle, noteFileName, SHARE_LINK_SOFT_LIMIT,
} from "../lib/notepad/share.js";
import { NOTEPAD_WRAPS, notepadWrap, wrapBackground, orbFace } from "../lib/notepad/wraps.js";

test("share round-trips plain, multiline and unicode notes", () => {
  for (const body of ["Tacos", "Line one\nLine two\n\n- milk", "Ωμέγα ✨ café — naïve"]) {
    const decoded = decodeNoteShare(encodeNoteShare(body, 1234567890));
    assert.equal(decoded.body, body);
    assert.equal(decoded.createdAt, 1234567890);
  }
});

test("encoded share is URL-fragment safe", () => {
  const encoded = encodeNoteShare("a+b/c=d?e&f#g ".repeat(50));
  assert.match(encoded, /^[A-Za-z0-9_-]+$/);
});

test("shareUrl puts the note in the fragment, never the path or query", () => {
  const { url, tooLong } = shareUrl("https://olympusverse.com/", "secret tacos", 42);
  assert.ok(url.startsWith("https://olympusverse.com/notepad/shared#n="));
  assert.equal(url.split("#")[0].includes("secret"), false);
  assert.equal(tooLong, false);
  assert.equal(noteFromHash(new URL(url).hash).body, "secret tacos");
});

test("long notes are flagged too long for a link, still decodable", () => {
  const body = "word ".repeat(4000);
  const { url, tooLong, encodedLength } = shareUrl("https://olympusverse.com", body);
  assert.equal(tooLong, true);
  assert.ok(encodedLength > SHARE_LINK_SOFT_LIMIT);
  assert.equal(noteFromHash(new URL(url).hash).body, body);
});

test("broken or foreign fragments decode to null, never throw", () => {
  for (const bad of ["", "#", "#n=", "#n=!!!", "#n=aGVsbG8", "#x=abc", null, undefined]) {
    assert.equal(noteFromHash(bad), null);
  }
  assert.equal(decodeNoteShare("not-base64!!"), null);
});

test("title and filename come from the first line", () => {
  assert.equal(noteTitle("Tacos\nmore"), "Tacos");
  assert.equal(noteTitle(""), "Untitled note");
  assert.equal(noteFileName("Tacos & Beer!"), "tacos-beer.txt");
  assert.equal(noteFileName("", "md"), "untitled-note.md");
});

test("wrap registry: 12 unique wraps, opaque backgrounds, orb faces", () => {
  assert.equal(NOTEPAD_WRAPS.length, 12);
  assert.equal(new Set(NOTEPAD_WRAPS.map((w) => w.id)).size, 12);
  for (const w of NOTEPAD_WRAPS) {
    assert.match(w.planned_path, /^public\/textures\/notepad\/[a-z-]+\.jpg$/);
    assert.ok(!/magenta/i.test(w.prompt));
    const bg = wrapBackground(w.id);
    assert.equal(bg.backgroundColor, w.fallback_base);
    assert.ok(bg.backgroundImage.includes("linear-gradient(rgba(4,8,16,"));
    assert.ok(orbFace(w.id).backgroundImage.includes("/textures/notepad/"));
  }
  assert.equal(notepadWrap("nope"), null);
  assert.deepEqual(wrapBackground("nope"), {});
});
