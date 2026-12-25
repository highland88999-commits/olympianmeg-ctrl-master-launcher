// Agent personality (Merlin Dec 25 2026): "Give them
// personality. Give some agents some skills and a sense of
// humor." Every roster character has a voice, a humor level,
// real skills and lines; silent characters never speak.
import { readFileSync } from 'fs';
import {
  AGENT_PERSONALITY, agentPersonalityFor, agentPersonalitySummary,
  agentLine, humorLabel, agentSkills, skillLevel, hasSkill,
  bestAt, agentShouldSpeak, agentPersonalityCoverage, resolveAgentId,
} from '../lib/characters/agent-personality.js';
import { CHARACTERS } from '../lib/characters/roster.js';
import { getEmbodiment } from '../lib/characters/embodiment.js';

let passed = 0, failed = 0;
const t = (name, cond) => { if (cond) passed++; else { failed++; console.error(`FAIL: ${name}`); } };

// Coverage: all 59, nobody left dead inside.
const cov = agentPersonalityCoverage();
t('all roster covered', cov.covered === cov.total && cov.total === 59);
for (const c of CHARACTERS) {
  const a = AGENT_PERSONALITY[c.id];
  t(`${c.id} voice`, !!a && typeof a.voice === 'string' && a.voice.length > 2);
  t(`${c.id} ranges`, a && [a.humor, a.chat, a.warmth, a.menace].every((v) => v >= 0 && v <= 1));
  t(`${c.id} skills`, a && a.skills.length >= 3
    && a.skills.every(([n, l]) => typeof n === 'string' && l >= 1 && l <= 5));
  if (a && a.silent) {
    t(`${c.id} silent cue`, typeof a.cue === 'string' && a.cue.length > 5 && a.humor === 0 && a.chat === 0);
    t(`${c.id} silent no lines`, Object.values(a.lines).every((ls) => ls.length === 0));
  } else if (a) {
    t(`${c.id} lines`, ['greet', 'idle', 'taunt', 'hurt', 'win']
      .every((ctx) => a.lines[ctx].length >= 1 && a.lines[ctx].every((l) => l.length <= 140)));
  }
}

// Humor is real for the funny ones, absent for the silent ones.
t('deadpool hilarious', humorLabel('q034-deadpool') === 'hilarious');
t('bugs hilarious', humorLabel('q031-bugs-bunny') === 'hilarious');
t('venkman hilarious', humorLabel('q025-peter-venkman') === 'hilarious');
t('jason silent', humorLabel('q002-jason-voorhees') === 'silent');
t('myers silent', humorLabel('q003-michael-myers') === 'silent');
t('pinhead rarely', humorLabel('q008-pinhead') === 'rarely');
t('some agents funny', CHARACTERS.filter((c) => AGENT_PERSONALITY[c.id].humor >= 0.6).length >= 15);
t('some agents silent', CHARACTERS.filter((c) => AGENT_PERSONALITY[c.id].silent).length >= 8);

// Lines: deterministic rotation, silent cue, unknown stays quiet.
t('line rotates', agentLine('q034-deadpool', 'greet', 0) !== agentLine('q034-deadpool', 'greet', 1));
t('line deterministic', agentLine('q034-deadpool', 'greet', 3) === agentLine('q034-deadpool', 'greet', 3));
t('silent returns cue', /head tilt/.test(agentLine('q002-jason-voorhees', 'taunt', 0)));
t('unknown null', agentLine('nobody', 'greet', 0) === null && agentPersonalityFor('nobody') === null);
t('kombat id resolves', resolveAgentId('t-800') === 'q017-t-800-terminator'
  && typeof agentLine('t-800', 'win', 0) === 'string');

// Skills: usable, levelled, searchable.
t('egon science 5', skillLevel('q027-egon-spengler', 'science') === 5);
t('ripley repair', hasSkill('q019-ellen-ripley', 'ship repair', 4));
t('jason no science', skillLevel('q002-jason-voorhees', 'science') === 0);
t('bestAt repair', bestAt('repair', 4).length >= 3
  && bestAt('repair', 4).every((r) => r.level >= 4));
t('skills sorted', agentSkills('q037-iron-man')[0].level === 5);

// Speaking law: silent never, cooldown, earshot, small-talk gate.
t('silent never speaks', agentShouldSpeak('q003-michael-myers', { distanceM: 1 }).speak === false);
t('deadpool speaks close', agentShouldSpeak('q034-deadpool', { distanceM: 3 }).speak === true);
t('cooldown gates', agentShouldSpeak('q034-deadpool', { distanceM: 3, sinceLastMs: 100 }).speak === false);
t('earshot gates', agentShouldSpeak('q034-deadpool', { distanceM: 100 }).speak === false);
t('pinhead no small talk', agentShouldSpeak('q008-pinhead', { distanceM: 2, context: 'idle' }).speak === false);
t('pinhead may taunt', agentShouldSpeak('q008-pinhead', { distanceM: 2, context: 'taunt' }).speak === true);

// Wiring: embodiment carries the summary; picker + Kombat use it.
const emb = getEmbodiment('q034-deadpool');
t('embodiment agent', !!emb.agent && emb.agent.humor >= 0.85 && emb.agent.skills.length >= 3
  && typeof emb.agent.greet === 'string');
t('summary silent', agentPersonalitySummary('q002-jason-voorhees').silent === true);
const picker = readFileSync(new URL('../components/characters/CharacterPicker.jsx', import.meta.url), 'utf8');
t('picker card', picker.includes('displayEmb.agent') && picker.includes('humor'));
const engine = readFileSync(new URL('../app/kombat/engine.js', import.meta.url), 'utf8');
t('kombat taunt+win lines', engine.includes("agentLine(cpu.id, 'taunt'")
  && engine.includes("agentLine(winner.id, 'win'"));

console.log(`agent-personality: PASS ${passed} FAIL ${failed}`);
if (failed) process.exit(1);
