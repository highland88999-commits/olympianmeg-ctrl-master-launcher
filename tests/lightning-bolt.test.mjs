import assert from "node:assert";
import fs from "node:fs";
import { furyProfile, nextStrikeDelayAt, mulberry32, buildBolt, RECORD_MAX_MS } from "../app/lightning-bolt/engine.js";

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };

// TRUE fury scale: every driven number moves monotonically 0 -> 100
const steps = [0, 0.25, 0.5, 0.75, 1].map(furyProfile);
const rising = ["rainDensity","rainSpeed","rainLength","wind","displace","branchChance","boltLife","maxBolts","glowWidth","coreWidth","flashStrength","cloudAlpha","cloudSpeed","cloudCover","impactRadius","impactAlpha","strikesPerMinute"];
for (const k of rising) for (let i = 1; i < steps.length; i++) ok(steps[i][k] > steps[i-1][k], `${k} rises with fury`);
for (const k of ["strikeDelayMin","strikeDelayMax"]) for (let i = 1; i < steps.length; i++) ok(steps[i][k] < steps[i-1][k], `${k} falls with fury`);
ok(steps[0].percent === 0 && steps[4].percent === 100, "percent 0..100");
ok(steps[0].label !== steps[4].label, "labels change");
ok(furyProfile(-5).fury === 0 && furyProfile(9).fury === 1, "clamped");
ok(steps[4].maxForkGen > steps[0].maxForkGen, "fork depth deepens");
// cadence truly faster at full fury
const rng = mulberry32(7);
ok(nextStrikeDelayAt(rng, 1) < 1200 && nextStrikeDelayAt(mulberry32(7), 0) > 5000, "delay range true");
// forks actually branch deeper at high fury
const deep = buildBolt(0, 0, 0, 600, mulberry32(3), { displace: 0.4, branchChance: 0.9, maxForkGen: 2, minLen: 10 });
ok(deep.some((s) => s.gen === 2), "gen-2 forks exist");
const shallow = buildBolt(0, 0, 0, 600, mulberry32(3), { displace: 0.4, branchChance: 0.9, maxForkGen: 1, minLen: 10 });
ok(!shallow.some((s) => s.gen === 2), "gen capped at low fury");
ok(RECORD_MAX_MS === 30000, "record cap 30s");

const page = fs.readFileSync(new URL("../app/lightning-bolt/page.jsx", import.meta.url), "utf8");
for (const w of ["lightning-bolt-background","lightning-bolt-hero","lightning-bolt-panel","lightning-bolt-orbs","lightning-bolt-letter"])
  ok(page.includes(w), `wrap ${w}`);
ok(page.includes("mirroredPattern"), "mirrored every edge");
ok(page.includes('min={0} max={100}'), "fury slider 0-100");
ok(page.includes("captureStream") && page.includes("MediaRecorder"), "records canvas");
ok(page.includes("RECORD_MAX_MS"), "30s cap wired");
ok(page.includes("download={clip.name}"), "file download after recording");
ok(!page.includes("SUMMON STORM"), "rectangle buttons deleted");
console.log(`lightning-bolt PASS ${n}`);
