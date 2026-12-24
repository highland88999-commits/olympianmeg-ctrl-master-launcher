import assert from "node:assert";
import { readFileSync } from "node:fs";
import {
  GRADIENTS, gradientById, gradientColor,
  MAX_RECORD_SECONDS, pickRecordingMime, recordingExtension, recordingFilename,
} from "../app/hyperion-gravitas/hyper.js";

let pass = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pass++; };

// gradients: real presets, ordered stops, dark -> bright
ok(GRADIENTS.length >= 6, "at least six gradient presets");
for (const g of GRADIENTS) {
  ok(g.stops.length >= 4, `${g.id} has stops`);
  ok(g.stops[0][0] === 0 && g.stops[g.stops.length - 1][0] === 1, `${g.id} spans 0..1`);
  for (let i = 1; i < g.stops.length; i++) ok(g.stops[i][0] > g.stops[i - 1][0], `${g.id} stops ordered`);
}
ok(gradientById("ember").id === "ember", "gradientById finds preset");
ok(gradientById("nope").id === GRADIENTS[0].id, "gradientById falls back");
const aurora = gradientById("aurora").stops;
ok(gradientColor(aurora, 0) !== gradientColor(aurora, 1), "gradient shades dark to bright");
ok(gradientColor(aurora, -5) === gradientColor(aurora, 0), "gradient t clamps low");
ok(gradientColor(aurora, 9) === gradientColor(aurora, 1), "gradient t clamps high");
ok(/^rgba\(\d+,\d+,\d+,0\.95\)$/.test(gradientColor(aurora, 0.5, 0.5)), "gradient color is rgba");

// recording law: 30 seconds max, mp4 preferred, honest filename
ok(MAX_RECORD_SECONDS === 30, "recording cap is 30 seconds");
ok(pickRecordingMime(() => true) === "video/mp4;codecs=avc1", "mp4 preferred");
ok(pickRecordingMime((m) => m.startsWith("video/webm")) === "video/webm;codecs=vp9,opus", "webm fallback");
ok(pickRecordingMime(() => false) === "", "unsupported -> empty mime");
ok(recordingExtension("video/mp4") === "mp4" && recordingExtension("video/webm") === "webm", "extensions");
ok(recordingFilename(new Date(2026, 11, 23, 19, 48, 5), "video/webm") === "hyperion-gravitas-20261223-194805.webm", "filename stamp");

// page wiring pins
const page = readFileSync(new URL("../app/hyperion-gravitas/page.jsx", import.meta.url), "utf8");
for (const pin of [
  "createRadialGradient", "createLinearGradient", "gradientColor(",
  "captureStream(30)", "MediaRecorder", "MAX_RECORD_SECONDS",
  "downloadClip(clip)", "audioStream", "REC",
]) ok(page.includes(pin), `page wires ${pin}`);
ok(!page.includes("nothing is recorded"), "stale no-recording note removed");

console.log(`hyperion-gravitas PASS ${pass}`);
