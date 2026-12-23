// Atlantis 2 synchronized tsunami (Merlin, Dec 22 2026): copy
// of the Atlantis program at /atlantis-2 with the Artemis buoy
// warning + 80 m tsunami synchronized to the 360° roll, copy
// only — original Atlantis untouched. Pure timeline law in
// lib/atlantis2/tsunami.js.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BELTED_AT_SECONDS, BUOY_COUNT, BUOY_DISTANCE_M, IMPACT_AT_SECONDS,
  MUSTER_SECONDS, SEALED_AT_SECONDS, TSUNAMI_HEIGHT_M, TSUNAMI_PHASES,
  TSUNAMI_TOTAL_SECONDS, buoyLayout, seaLevelAt, tsunamiLabel,
  tsunamiPhaseAt, waveDistanceAt, waveRingAt,
} from '../lib/atlantis2/tsunami.js';
import { ROLL_SECONDS, modeSpec } from '../lib/atlantis/city.js';
import { DIRECTORY } from '../lib/skyscraper/tower-directory.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; };

// Exact Merlin numbers.
ok(BUOY_DISTANCE_M === 10000, 'Artemis buoys 10 km out');
ok(TSUNAMI_HEIGHT_M === 80, 'tsunami 80 m');
ok(ROLL_SECONDS === 24, 'roll still 24 s');

// Phase ordering: warning -> recede -> sit -> buckle -> seal ->
// roll (impact, synchronized) -> pass -> unbuckle -> resume.
assert.deepEqual(
  TSUNAMI_PHASES.map((p) => p.id),
  ['warning', 'recede', 'sit', 'buckle', 'seal', 'roll', 'pass', 'unbuckle', 'resume'],
);
n += 1;
ok(TSUNAMI_PHASES.find((p) => p.id === 'roll').seconds === 24, 'roll phase 24 s');
ok(Math.abs(TSUNAMI_TOTAL_SECONDS - 55.4) < 1e-9, 'total timeline 55.4 s');

// Seal + belts BEFORE impact; muster window is generous.
ok(SEALED_AT_SECONDS < IMPACT_AT_SECONDS, 'Aegis sealed before wave hits');
ok(BELTED_AT_SECONDS < IMPACT_AT_SECONDS, 'pods belted before wave hits');
ok(MUSTER_SECONDS >= 15, 'warning+recede give >=15 s to muster to pods');
ok(Math.abs(IMPACT_AT_SECONDS - 19.6) < 1e-9, 'impact at 19.6 s (countdown start)');

// Phase sampling across the timeline.
const at = (t) => tsunamiPhaseAt(t);
ok(at(0).phase === 'warning' && at(0).mustering, 'ROLL press = buoy warning + muster');
ok(at(0).countdownS === IMPACT_AT_SECONDS, 'countdown starts at impact time');
ok(at(0).waveDistanceM === 10000, 'wave detected at the 10 km ring');
ok(at(10).phase === 'recede' && at(10).mustering, 'recede while mustering');
ok(at(10).seaLevel01 < 0, 'sea dropping during recede');
ok(at(15.5).phase === 'sit' && !at(15.5).sealed, 'sit before seal');
ok(at(17.5).phase === 'buckle' && at(17.5).beltAmount > 0, 'belts buckling');
ok(at(19).phase === 'seal' && at(19).sealed && at(19).belted, 'sealed + belted pre-impact');
ok(at(IMPACT_AT_SECONDS + 0.01).phase === 'roll', 'impact = roll start (synchronized)');
ok(at(IMPACT_AT_SECONDS + 12).roll01 === 0.5, 'mid-roll at 12 s into the wave');
ok(at(IMPACT_AT_SECONDS + 12).sealed && at(IMPACT_AT_SECONDS + 12).belted,
  'sealed + belted through the wave/roll');
const pass = at(IMPACT_AT_SECONDS + 24 + 3);
ok(pass.phase === 'pass' && pass.sealed && pass.belted && pass.roll01 === 1,
  'wave passes while still sealed + belted');
ok(at(TSUNAMI_TOTAL_SECONDS - 5).phase === 'unbuckle', 'unbuckle after the wave');
ok(at(TSUNAMI_TOTAL_SECONDS - 1).phase === 'resume', 'resume last');
ok(at(TSUNAMI_TOTAL_SECONDS + 5).done && !at(TSUNAMI_TOTAL_SECONDS + 5).sealed, 'done, open');

// Countdown + wave distance close monotonically to impact.
let prevCd = Infinity; let prevDist = Infinity;
for (let t = 0; t <= IMPACT_AT_SECONDS; t += 0.7) {
  const s = at(t);
  ok(s.countdownS <= prevCd && s.waveDistanceM <= prevDist, `countdown/distance close at ${t}`);
  prevCd = s.countdownS; prevDist = s.waveDistanceM;
}
ok(waveDistanceAt(IMPACT_AT_SECONDS) === 0, 'wave front at the island at impact');
ok(waveDistanceAt(TSUNAMI_TOTAL_SECONDS) < 0, 'wave gone past after pass');

// Sea level: normal -> fully receded (seabed exposed) -> back.
ok(seaLevelAt(0) === 0, 'sea normal at warning');
ok(seaLevelAt(15) === -1 && seaLevelAt(19) === -1, 'fully receded before impact');
ok(seaLevelAt(IMPACT_AT_SECONDS + 15) > -1, 'sea returning with the wave');
ok(seaLevelAt(TSUNAMI_TOTAL_SECONDS) === 0, 'sea normal after pass');

// HUD labels carry Merlin's exact words.
ok(tsunamiLabel('warning', 20, 10000).includes('ARTEMIS BUOYS'), 'label: ARTEMIS BUOYS');
ok(tsunamiLabel('warning', 20, 10000).includes('10 KM DISPLACEMENT'), 'label: 10 KM DISPLACEMENT');
ok(tsunamiLabel('warning', 20, 10000).includes('TSUNAMI 80 M'), 'label: TSUNAMI 80 M');
ok(tsunamiLabel('recede', 9, 4600).includes('WATER RECEDING'), 'label: WATER RECEDING');
ok(tsunamiLabel('seal', 1, 500).includes('AEGIS SEALED'), 'label: AEGIS SEALED');
ok(at(0).label.includes('IMPACT IN 20 S'), 'countdown in the warning label');

// Buoy ring: 12 buoys, true 10 km, visual at island scale.
for (const mode of ['scaled', 'literal']) {
  const buoys = buoyLayout(mode);
  const spec = modeSpec(mode);
  ok(buoys.length === BUOY_COUNT && BUOY_COUNT === 12, `${mode}: 12 Artemis buoys`);
  ok(buoys.every((b) => b.distanceM === 10000), `${mode}: every buoy 10,000 m out (honest)`);
  ok(buoys.every((b) => Math.abs(Math.hypot(b.x, b.z) - 10000 * spec.scale) < 1e-6),
    `${mode}: visual ring at island scale (${10000 * spec.scale})`);
}

// Wave ring: true 80 m height, hole never inside the dome
// footprint (water never through the canopy), closes to the
// dome exactly in sync with the roll, recedes on pass.
for (const mode of ['scaled', 'literal']) {
  const spec = modeSpec(mode);
  const start = waveRingAt(0, mode);
  ok(start.heightM === 80 && Math.abs(start.heightVisual - 80 * spec.scale) < 1e-9,
    `${mode}: wave height true 80 m at island scale`);
  ok(Math.abs(start.radius - 10000 * spec.scale) < 1e-6, `${mode}: wall starts at buoy ring`);
  for (let t = 0; t <= TSUNAMI_TOTAL_SECONDS; t += 0.9) {
    const wr = waveRingAt(t, mode);
    ok(wr.innerRadius >= wr.domeFootprint - 1e-9 && wr.waterThroughCanopy === false,
      `${mode}: wall hole outside dome footprint at ${t.toFixed(1)}s`);
  }
  const impact = waveRingAt(IMPACT_AT_SECONDS, mode);
  ok(impact.radius <= spec.radius * 1.03, `${mode}: wall at the dome at impact/roll start`);
  const midRoll = waveRingAt(IMPACT_AT_SECONDS + 12, mode);
  ok(midRoll.visible && midRoll.opacity01 > 0.8, `${mode}: wall around sealed dome mid-roll`);
  const after = waveRingAt(TSUNAMI_TOTAL_SECONDS, mode);
  ok(!after.visible, `${mode}: wall gone after pass/resume`);
}

// Directory: Atlantis 2 right next to Atlantis, same floor.
const ai = DIRECTORY.findIndex((e) => e.route === '/atlantis');
ok(ai >= 0 && DIRECTORY[ai + 1].route === '/atlantis-2'
  && DIRECTORY[ai + 1].name === 'Atlantis 2'
  && DIRECTORY[ai + 1].floor === DIRECTORY[ai].floor,
'Atlantis 2 directory entry next to Atlantis');

// Wiring guards: copy carries the feature, original does not;
// copy never fires/reacts to the shared original-Atlantis roll.
const scene2 = readFileSync(new URL('../components/atlantis2/Atlantis2Scene.jsx', import.meta.url), 'utf8');
const scene1 = readFileSync(new URL('../components/atlantis/AtlantisScene.jsx', import.meta.url), 'utf8');
const page2 = readFileSync(new URL('../app/atlantis-2/page.jsx', import.meta.url), 'utf8');
ok(scene2.includes('tsunamiPhaseAt') && scene2.includes('ARTEMIS') && scene2.includes('TSUNAMI'),
  'Atlantis2Scene wires tsunami + buoys + wall');
ok(!scene1.includes('tsunami') && !scene1.includes('ARTEMIS'), 'original Atlantis scene untouched by tsunami');
ok(!scene2.includes("fetch('/api/atlantis/roll'"), 'copy never fires original Atlantis shared roll');
ok(scene2.includes("fetch('/api/atlantis/pods'"), 'copy reuses pods registry API');
ok(page2.includes('Atlantis2Scene') && page2.includes('tsunamiLabel'), 'page renders copy + tsunami HUD');
for (const keep of ['benchLayout', 'podLayout', 'compassTo', 'rollFirstPersonView', 'stepBoat']) {
  ok(scene2.includes(keep), `copy keeps Atlantis feature: ${keep}`);
}

console.log(`atlantis2-tsunami: ${n} checks passed`);
