// Flash run + Wick walk (Merlin Dec 29): sprint like the
// Flash, walk like John Wick. Pure-law pins.
import assert from 'node:assert';
import { strideLaw, wickWalkLaw } from '../lib/combat/conviction.js';
import { gaitPose } from '../lib/skyscraper/gait.js';
import { flashTrailLaw } from '../lib/powerups/superspeed.js';
import { readFileSync } from 'node:fs';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

const walk = strideLaw({ speed: 4.2 });
const sprint = strideLaw({ speed: 9 });
const flash = strideLaw({ speed: 84 }); // 20x super-speed
ok(walk.flash === 0 && sprint.flash > 0 && flash.flash === 1, 'flash ramps sprint->super');
ok(flash.amp > sprint.amp && sprint.amp > walk.amp, 'stride lengthens');
ok(flash.lean > sprint.lean && flash.lean <= 0.39, 'ankle lean committed, capped');
ok(flash.armPumpFlex > 1.4 && walk.armPumpFlex === 0.5, 'elbows pump at right angle');
ok(flash.kneeDrive > sprint.kneeDrive, 'knee drive rises');
ok(flash.flight === 1 && walk.flight === 0, 'flight phase only at flash');
ok(flash.phaseRate < strideLaw({ speed: 84, gaitHz: 3.1 }).phaseRate * 1.01
  && flash.phaseRate / (3.1 * Math.PI) <= 3.11, 'cadence capped, no strobe');
ok(strideLaw({ speed: 0 }).phaseRate === 0, 'stopped never cycles');

const wick = wickWalkLaw({ speed: 4.2, tSeconds: 2, phase: 1 });
ok(wick.band > 0.9, 'wick band at walk pace');
ok(wickWalkLaw({ speed: 20 }).band === 0, 'wick hands over to flash at sprint');
ok(wickWalkLaw({ speed: 0 }).band === 0, 'no wick standing still');
ok(Math.abs(wick.headScanYaw) <= 0.53 && wick.handReadyFlex > 0.4, 'head scan + ready hands');
ok(wick.strideAmp > 1 && wick.lean > 0 && wick.lean < 0.05, 'purposeful, upright');

const gJog = gaitPose({ speedMps: 9, courage: true, phase: 1 });
const gFlash = gaitPose({ speedMps: 84, courage: true, phase: 1 });
ok(gFlash.flash === 1 && gJog.flash === 0, 'group flash factor');
ok(gFlash.armSwing > gJog.armSwing && gFlash.lean > gJog.lean && gFlash.lean <= 0.17,
  'group pump + modest lean (no stack slouch)');
ok(gFlash.cadence > gJog.cadence, 'group cadence rises');

const t0 = flashTrailLaw({ speedMps: 0, flow: 0 });
const t1 = flashTrailLaw({ speedMps: 84, flow: 1 });
ok(t1.ghostCount === 12 && t1.ghostStretch > 3 && t1.speedLineCount === 24, 'trail full at super');
ok(t1.auraOpacity > 0.7 && t1.fovKick >= 20, 'aura + fov stronger');
ok(t0.ghostOpacity === 0 && t0.speedLineOpacity === 0, 'nothing when stopped');

const driver = readFileSync(new URL('../lib/kombat/pose-driver.js', import.meta.url), 'utf8');
ok(driver.includes('wickWalkLaw') && driver.includes('stride.flash'), 'driver wired');
ok(driver.includes('chin') || driver.includes('Chin level'), 'head counter present');
const engine = readFileSync(new URL('../app/skyscraper/components/NexusEngine.jsx', import.meta.url), 'utf8');
ok(engine.includes('flashTrailLaw') && engine.includes('speedline-'), 'engine trail+lines wired');
console.log(`flash-run-wick-walk ${n} pass`);
