import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { videoMuted, soundNote } from "../lib/nexus-symbiote/sound.js";
import { SYMBIOTE_WRAPS } from "../lib/nexus-symbiote/wraps.js";

test("uploaded clip plays with sound when Sound is on", () => {
  assert.equal(videoMuted("upload", true), false);
  assert.equal(videoMuted("upload", false), true);
});
test("camera is never monitored (feedback), mic is record-only", () => {
  assert.equal(videoMuted("camera", true), true);
  assert.equal(videoMuted("camera", false), true);
});
test("demo hum follows the Sound orb", () => {
  assert.equal(videoMuted("demo", true), false);
  assert.match(soundNote("demo", true, false), /hum/);
});
test("iOS block is stated plainly, tap Sound is the gesture", () => {
  assert.match(soundNote("upload", true, true), /tap the Sound orb/);
});
test("page: mic no longer controls muting; Sound orb wired", () => {
  const page = readFileSync(new URL("../app/nexus-symbiote/page.jsx", import.meta.url), "utf8");
  assert.ok(!page.includes("muted={!micOn}"));
  assert.ok(page.includes("toggleSound"));
  assert.ok(page.includes('wrapId={soundOn ? "sound-orb" : "mute-orb"}'));
  assert.ok(page.includes("video.captureStream")); // clip audio into recording
});
test("sound/mute wrap rows packaged", () => {
  const ids = SYMBIOTE_WRAPS.map((w) => w.id);
  assert.ok(ids.includes("sound-orb") && ids.includes("mute-orb"));
  assert.equal(SYMBIOTE_WRAPS.length, 14);
});
