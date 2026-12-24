// lib/enyo/characters.js — Enyo's fighters are OUR characters.
// Merlin, Dec 23 2026: "Replace the characters in enyo with our
// characters" + "Enyo AI target each other too".
//
// The five AI slots are roster characters (lib/characters/roster.js),
// embodied as their real GLBs in the arena. Names in the kill feed
// and scoreboard are the characters' own names. The procedural
// soldier stays only as the load fallback — never the final look.
//
// Team law: team battle keeps blue vs red (allies never target each
// other, enemies do). Free-for-all gives every fighter its OWN team
// key, so the AI targets each other as well as the player — before
// this, every FFA bot shared team 'red' and could only hunt you.

import { getCharacterById } from '../characters/roster.js';

// Bot slot -> roster character. Blue allies first (slots 0-1), then
// the red side (2-4); free-for-all fields the same five.
export const ENYO_FIGHTER_IDS = [
  'q034-deadpool', // slot 0 — blue ally
  'q035-wolverine', // slot 1 — blue ally
  'q013-darth-vader', // slot 2 — red
  'q012-predator', // slot 3 — red
  'q017-t-800-terminator', // slot 4 — red
];

export function enyoFighter(botId) {
  const characterId = ENYO_FIGHTER_IDS[botId % ENYO_FIGHTER_IDS.length];
  const character = getCharacterById(characterId);
  return {
    characterId,
    name: character ? character.name : characterId,
  };
}

// The team key a bot fights under. Team battle: 'blue' | 'red'.
// Free-for-all: a private key per bot, so nearestEnemy / retaliation
// treat every other fighter (and the player) as a target.
export function enyoTeamKey(mode, botId, side) {
  return mode === 'tdm' ? side : `ffa-${botId}`;
}
