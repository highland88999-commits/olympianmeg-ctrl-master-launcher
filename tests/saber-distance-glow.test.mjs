// Crossed-saber distance glow (Merlin Dec 27 2026 21:36 CST):
// blades glow and be seen from a distance — floor close, max
// moving away, fog off.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
    SABER_GLOW_FLOOR_DISTANCE, SABER_GLOW_MAX_DISTANCE,
    saberDistanceGlowFactor, saberGlowAt,
} from '../lib/skyscraper/saber-distance-glow.js';

const exterior = readFileSync(new URL('../app/skyscraper/components/Exterior.jsx', import.meta.url), 'utf8');

let n = 0;
const t = (name, cond) => { assert.ok(cond, name); n++; console.log('ok -', name); };

t('floor at/inside floor distance', saberDistanceGlowFactor(0) === 0
    && saberDistanceGlowFactor(SABER_GLOW_FLOOR_DISTANCE) === 0);
t('max at/beyond max distance', saberDistanceGlowFactor(SABER_GLOW_MAX_DISTANCE) === 1
    && saberDistanceGlowFactor(800) === 1);
t('ramp rises moving away', saberDistanceGlowFactor(60) > 0
    && saberDistanceGlowFactor(60) < saberDistanceGlowFactor(120)
    && saberDistanceGlowFactor(120) < 1);
t('unknown distance fails bright, never dark', saberDistanceGlowFactor(NaN) === 1);
const floor = saberGlowAt(0);
const max = saberGlowAt(1);
t('opacity floor close, max away', floor.innerOpacity < max.innerOpacity
    && floor.outerOpacity < max.outerOpacity && max.innerOpacity <= 1);
t('girth + core brightness swell with distance', floor.outerScale < max.outerScale
    && floor.innerScale < max.innerScale && floor.coreScale < max.coreScale
    && floor.coreBrightness < max.coreBrightness);
t('fog off on core and glow sheaths', exterior.includes('saberCoreMat = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false })')
    && exterior.includes('depthWrite: false, side: THREE.DoubleSide, fog: false'));
t('node measures camera distance each frame', exterior.includes('camera.position.distanceTo(saberNodeWorldPos)')
    && exterior.includes('saberDistanceGlowFactor(') && exterior.includes('saberGlowAt(factor)'));
t('both blades scaled by the ramp', exterior.includes('ref={redOuterRef}') && exterior.includes('ref={blueOuterRef}')
    && exterior.includes('ref={redCoreRef}') && exterior.includes('ref={blueCoreRef}'));
t('entry still goes to native saber forge', exterior.includes("window.location.assign('/saber-forge')"));

console.log(`saber-distance-glow: ${n}/${n} pass`);
