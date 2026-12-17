// lib/agent-forge/guide.js — Olympus guide knowledge + Gemini reply parsing
// for the Agent Forge chat (/agent-forge, app/api/user-agents).
//
// Every forged agent doubles as an Olympus guide: it knows the main realms
// and answers with real links. Routes below are verified app/ directories —
// the agent must never invent a route that is not listed here.

export const OLYMPUS_ORIGIN = 'https://olympusverse.com';

// [route, name, one-line what-it-is]
export const REALM_GUIDE = [
  ['/', 'The Hub', 'the central concourse — tap the Concourse Orb for the portal menu to every world'],
  ['/earth-2', 'Earth 2', 'ownable land parcels, Free Commons, dinosaurs, BASE orb'],
  ['/mars-2', 'Mars 2', 'mines (iron, silicon, titanium, water-ice), barracks, orb spaceship, endless roam'],
  ['/mars', 'Mars 1', 'the original Mars'],
  ['/jupiter-2', 'Jupiter 2', 'street-level storms, summonable speeder, lightning monsters, the Oblivion lever'],
  ['/jupiter-1', 'Jupiter 1', 'the original Jupiter; helium is found here'],
  ['/blade-runner', 'Blade Runner', 'neon city, walk-through portals, Tyrell and Bradbury interiors'],
  ['/middle-earth', 'Middle-earth', 'horse summoning, dragon, open roaming'],
  ['/hamunaptra', 'Hamunaptra', 'Anubis, gold, ancient-city exploration'],
  ['/alien', 'Alien', 'the hunt — backpack weapons, glowing portals'],
  ['/predator', 'Predator', 'the hunt from the other side'],
  ['/alien-predator', 'Alien vs Predator crossover', 'three-way hunt'],
  ['/babel', 'Babel', 'the tower of pocket universes'],
  ['/mega-city', 'Mega City', 'the big city realm'],
  ['/coney-island', 'Coney Island', 'boardwalk and rides'],
  ['/labyrinth', 'Labyrinth', 'the maze realm'],
  ['/god-realm', 'God Realms', 'walkable god planets, entered from the concourse portals'],
  ['/heaven', 'Heaven', 'where souls go after the Land of the Dead'],
  ['/store', 'Omega Store', 'hoodies and apparel, printed on demand'],
  ['/music', 'Music', 'all your streaming and stored music in one place'],
  ['/saber-forge', 'Saber Forge', 'forge your own lightsaber, free'],
  ['/world-engine', 'World Engine', 'build your own worlds and assets'],
  ['/agent-forge', 'Agent Forge', 'create your own private personal agent (this page)'],
  ['/wallet', 'Wallet', 'your currencies and balances'],
  ['/profile', 'Profile', 'your profile, creations and backpack'],
  ['/hermes', 'HERMES', 'the curated directory of sites across the multiverse'],
  ['/order-67', 'Order 67', 'holographic peer-to-peer calls with a 6-character code'],
];

export function realmLink(route) {
  return route === '/' ? OLYMPUS_ORIGIN : `${OLYMPUS_ORIGIN}${route}`;
}

/** Guide-duty block appended to every forged agent's system prompt. */
export function buildGuidePrompt() {
  const lines = REALM_GUIDE.map(
    ([route, name, what]) => `- ${name} — ${what}. Link: ${realmLink(route)}`
  ).join('\n');
  return [
    'OLYMPUS GUIDE DUTY: You also serve as a guide to Olympus (olympusverse.com).',
    'When the user asks where something is, what a realm is, or what to do next,',
    'answer from this list and ALWAYS include the full link for any realm you mention,',
    'written out in full (for example https://olympusverse.com/mars-2) so it is tappable.',
    'Never invent a realm, route, price or feature that is not listed here — if you do',
    'not know, say so plainly and point them at the Hub portal menu instead.',
    'The Land of the Dead has no direct link: it is reached only by falling through',
    'the floor, so never send a link for it.',
    '',
    lines,
  ].join('\n');
}

/** Join every text part of the first candidate; '' when there is no text. */
export function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((p) => (typeof p?.text === 'string' ? p.text : ''))
    .join('')
    .trim();
}

/**
 * Honest, user-facing reason a Gemini call produced no reply.
 * Never a fake/empty "synthesized" answer: name what actually happened
 * (HTTP status + the provider's own message, or the block/finish reason).
 */
export function geminiFailureMessage(status, data) {
  const providerMsg =
    typeof data?.error?.message === 'string' ? data.error.message.slice(0, 300) : '';
  if (status && (status < 200 || status >= 300)) {
    return providerMsg
      ? `The agent's uplink was refused (HTTP ${status}: ${providerMsg}). Your message was not saved — try again, and if it keeps happening the GEMINI_API_KEY on the server needs checking.`
      : `The agent's uplink was refused (HTTP ${status}). Your message was not saved — try again in a moment.`;
  }
  const block = data?.promptFeedback?.blockReason;
  if (block) {
    return `The agent could not answer that one (blocked by the provider: ${block}). Your message was not saved — try rephrasing.`;
  }
  const finish = data?.candidates?.[0]?.finishReason;
  if (finish && finish !== 'STOP') {
    return `The agent's reply stopped early (${finish}) and came back empty. Your message was not saved — try again.`;
  }
  return 'The agent came back with an empty reply. Your message was not saved — try again in a moment.';
}
