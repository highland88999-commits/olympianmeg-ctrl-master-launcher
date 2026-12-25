// Infinity Drive record/download + evolve-as-you-move (Merlin Dec 25 2026).
import assert from "node:assert";
import fs from "node:fs";
import {
  createFlight, stepFlight, evolutionForMovement, EVOLUTION_STAGES,
  pickRecordingMime, recordingExtension, recordingFilename, MAX_RECORD_SECONDS,
} from "../app/to-infinity-and-beyond/warp.js";

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };

// Evolution stages: six forms, thresholds rising, names pinned.
assert.equal(EVOLUTION_STAGES.length, 6); n++;
assert.deepEqual(EVOLUTION_STAGES.map((s) => s.name),
  ["Starfield", "Nebula Bloom", "Spiral Galaxies", "Ring Worlds", "Black Hole Heart", "Infinity Bloom"]); n++;
for (let i = 1; i < EVOLUTION_STAGES.length; i++) {
  ok(EVOLUTION_STAGES[i].at > EVOLUTION_STAGES[i - 1].at, "thresholds rise");
}

// Movement is the fuel: flying grows it, steering grows it faster,
// and nothing grows without a step (paused = no evolution).
const calm = createFlight();
for (let i = 0; i < 600; i++) stepFlight(calm, 1 / 60, 0, 0);
ok(calm.movement > 0, "forward flight accumulates movement");
const steered = createFlight();
for (let i = 0; i < 600; i++) stepFlight(steered, 1 / 60, 1, 0);
ok(steered.movement > calm.movement, "steering evolves faster");
const punched = createFlight(); punched.overdrive = true;
for (let i = 0; i < 600; i++) stepFlight(punched, 1 / 60, 0, 0);
ok(punched.movement > calm.movement, "overdrive evolves faster");
const still = createFlight();
assert.equal(still.movement, 0); n++;
assert.equal(evolutionForMovement(still.movement).index, 0); n++;

// Continuous progress inside a stage, final form caps honestly.
const mid = evolutionForMovement(45 + (120 - 45) / 2);
assert.equal(mid.stage.name, "Nebula Bloom"); n++;
ok(Math.abs(mid.progress - 0.5) < 1e-9, "mid-stage progress is continuous");
ok(mid.intensity > 1 && mid.intensity < 2, "intensity interpolates between forms");
assert.equal(mid.next.name, "Spiral Galaxies"); n++;
const end = evolutionForMovement(100000);
assert.equal(end.stage.name, "Infinity Bloom"); n++;
assert.equal(end.final, true); n++;
assert.equal(end.next, null); n++;
assert.equal(end.progress, 1); n++;
// Every threshold lands exactly on its form.
for (const s of EVOLUTION_STAGES) {
  assert.equal(evolutionForMovement(s.at).stage.name, s.name); n++;
}

// Recording law: 30s cap, mp4 first for iPhone, honest extension/name.
assert.equal(MAX_RECORD_SECONDS, 30); n++;
assert.equal(pickRecordingMime((m) => m === "video/mp4"), "video/mp4"); n++;
assert.equal(pickRecordingMime((m) => m.includes("webm")), "video/webm;codecs=vp9,opus"); n++;
assert.equal(pickRecordingMime(() => false), ""); n++;
assert.equal(recordingExtension("video/mp4;codecs=avc1"), "mp4"); n++;
assert.equal(recordingExtension("video/webm"), "webm"); n++;
assert.equal(
  recordingFilename(new Date(2026, 11, 25, 2, 22, 43), "video/mp4", 12),
  "infinity-drive-20261225-022243-12s.mp4"); n++;

// Page wiring pins: recorder, download orb, evolution renderer, orbs only.
const page = fs.readFileSync(new URL("../app/to-infinity-and-beyond/page.jsx", import.meta.url), "utf8");
for (const needle of [
  "canvas.captureStream(30)", "new MediaRecorder", "MAX_RECORD_SECONDS",
  "download={clip.name}", "evolutionForMovement(flight.movement)",
  "stepFlight(flight, dt, steer.x, steer.y)", "Black Hole Heart",
  "Infinity Bloom", "Spiral galaxies", "Ring Worlds",
  "Recording is not supported in this browser.",
]) ok(page.includes(needle), `page wires ${needle}`);
ok(!page.includes("styles.punch"), "rectangle PUNCH button is gone, plain circle orb stands");

console.log(`infinity-record-evolve PASS ${n}`);
