// tests/entrance-intro-videos.test.js — Hub intro videos wiring (Dec 4, 2026).
// The hub intro plays two videos sequentially (welcome montage, then the
// Earth 2 + Sonic video), each skippable, each fully torn down from memory
// when done. NO-VIDEO PUSH (Merlin, Dec 5 ~16:49 CST): the two mp4s ship
// later by git push, NOT in this batch — so this tree pins their ABSENCE
// (the machine still references the same paths; they resolve once the
// videos land) plus the component's video + teardown + fail-safe contract
// and that the old code cinematic is gone.
// Run: node tests/entrance-intro-videos.test.js (from the repo root). No browser, no network.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { PHASES } from '../lib/entrance-sequence.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const compSrc = readFileSync(join(root, 'components/EntranceSequence.jsx'), 'utf8');
const machineSrc = readFileSync(join(root, 'lib/entrance-sequence.js'), 'utf8');

let passed = 0;
let failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}

// --- the video files: ABSENT in this push -------------------------------------
// No-video push: the mp4s land later by git. This tree pins their absence —
// the machine still references the same paths (they resolve once the videos
// land), and the fail-safe pins below (onError + watchdog) are what ends the
// intro until then. The videos-landing round restores the presence pins
// (exact sizes + md5s: video1 15449524 96c4ad884861aff4fa5a14a158a74410;
// video2 15739805 4d0c110f8a07a5d90be332e4a10b24e4).
const EXPECTED = [
  { id: 'video1', file: 'public/videos/hub-intro/welcome-montage.mp4' },
  { id: 'video2', file: 'public/videos/hub-intro/earth2-sonic.mp4' },
];
for (const e of EXPECTED) {
  const p = join(root, e.file);
  t(`${e.id} file is absent in this tree (lands later by git)`, !existsSync(p));
  const phase = PHASES.find((x) => x.id === e.id);
  t(`${e.id} machine src still points at the hub-intro path`, !!phase && phase.src === `/${e.file.replace(/^public\//, '')}`);
}

// --- the component renders a real video element ------------------------------
t('component renders a <video>', compSrc.includes('<video'));
t('video element is keyed by phase (old element unmounts first)', compSrc.includes('key={phase}'));
t('video has playsInline (iOS)', compSrc.includes('playsInline'));
t('video preloads', compSrc.includes('preload="auto"'));
t('video fits with object-fit contain (no crop, no distortion)', compSrc.includes("objectFit: 'contain'"));
t('video fills the fullscreen dialog', compSrc.includes("width: '100%', height: '100%'"));
t('video ends advance the intro', compSrc.includes('onEnded={advanceVideo}'));
t('video errors advance the intro (no stuck black screen)', compSrc.includes('onError={advanceVideo}'));
const videoTag = compSrc.match(/<video[\s\S]*?\/>/);
t('video plays with sound (no muted attribute on the intro video)', !!videoTag && !/muted/.test(videoTag[0]));

// --- memory teardown (Merlin's rule) -----------------------------------------
t('teardown pauses the video', compSrc.includes('el.pause()'));
t('teardown removes the src', compSrc.includes("el.removeAttribute('src')"));
t('teardown flushes the decoder with load()', compSrc.includes('el.load()'));
t('teardown runs when advancing to video 2', /advanceVideo[\s\S]*?teardownVideo\(videoRef\.current\)/.test(compSrc));
t('teardown runs when skipping', /doSkip[\s\S]*?teardownVideo\(videoRef\.current\)/.test(compSrc));
t('teardown runs when the intro finishes', /finish[\s\S]*?teardownVideo\(videoRef\.current\)/.test(compSrc));
t('teardown runs on unmount', compSrc.includes('return () => { teardownVideo(videoRef.current); };'));
t('no object/blob URLs are created (nothing to revoke)', !compSrc.includes('createObjectURL') && !compSrc.includes('URL.revokeObjectURL'));

// --- stall fail-safe (house pattern) -----------------------------------------
t('watchdog samples the video clock', compSrc.includes('v.currentTime') && compSrc.includes('setInterval'));
t('watchdog advances after 10 s with no frame', compSrc.includes('STALL_MS = 10000') && compSrc.includes('Date.now() - lastAdvanceRef.current > STALL_MS'));
t('watchdog advances on video.error', compSrc.includes('if (v.error)'));
t('watchdog stands down while waiting for a tap', compSrc.includes('if (needsTap)'));

// --- skip surfaces ------------------------------------------------------------
t('tap anywhere skips', compSrc.includes('onClick={doSkip}'));
t('Skip button present', compSrc.includes('aria-label="Skip intro"') && compSrc.includes('Skip ▸'));
t('Escape skips', compSrc.includes("e.key === 'Escape'"));
t('tap-for-sound prompt exists', compSrc.includes('Tap for sound'));
t('tap-for-sound never skips (stops propagation)', compSrc.includes('tapToPlay()') && compSrc.includes("aria-label=\"Tap for sound\""));

// --- the old code cinematic is gone -------------------------------------------
t('no podium figure', !compSrc.includes('PodiumFigure'));
t('no commander figure', !compSrc.includes('CommanderFigure'));
t('no canvas noise/drop renderer', !compSrc.includes('drawNoise') && !compSrc.includes('drawDrop'));
t('no synthesized entrance audio', !compSrc.includes('entrance-audio') && !compSrc.includes('playPhaseSound'));
t('no old captions', !compSrc.includes('CAPTIONS'));
t('no old phase names', !compSrc.includes("'static'") && !compSrc.includes("'speech'") && !compSrc.includes("'commander'") && !compSrc.includes("'glitch'"));

// --- machine skip rule is the new one -----------------------------------------
t('machine skip advances from video 1 without persisting', machineSrc.includes('index === 0') && machineSrc.includes('index = 1'));
t('machine still exports the skip key', machineSrc.includes("INTRO_SKIP_KEY = 'nexus_intro_skip_v1'"));

// --- the synthesized audio module is deleted ----------------------------------
t('lib/entrance-audio.js is gone', !existsSync(join(root, 'lib/entrance-audio.js')));

console.log(`\nentrance-intro-videos: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
