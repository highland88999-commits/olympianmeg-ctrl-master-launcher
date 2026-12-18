// lib/human-ai/local.js — honest local fallback for Human AI chat.
//
// When the provider key is missing (or the provider fails), chat used
// to dead-end with an error. Instead it answers locally: a plain,
// structured starter built from the user's own words, labelled LOCAL
// MODE so nobody mistakes it for a live AI reply. It never invents
// facts, sources or capabilities. Council mode has its own local
// seats in consensus.js.

import { languageName } from './languages.js';

export function localChatReply(prompt, language = 'en') {
  const clean = String(prompt ?? '').trim();
  const headline = clean.length > 90 ? clean.slice(0, 90).replace(/\s\S*$/, '') + '…' : clean;
  const isQuestion = /[?]\s*$/.test(clean)
    || /^(what|how|why|when|where|which|who|can|could|should|is|are|do|does)\b/i.test(clean);
  const langNote = language && language !== 'en'
    ? `\n\n(Local mode speaks plain English for now — your ${languageName(language)} choice is saved and the live voice will use it when connected.)`
    : '';
  const body = isQuestion
    ? `Here is a plain starting point on "${headline}":\n\n` +
      `1. Say what you already know about it, in one line.\n` +
      `2. Name the one thing you most need answered.\n` +
      `3. Check that one thing against a source you trust, then build from there.\n\n` +
      `Ask me again once the live voice is connected and I will go deeper.`
    : `Got it: "${headline}".\n\n` +
      `A clean way to start:\n` +
      `1. Write the finished result in one sentence.\n` +
      `2. List what you already have to work with.\n` +
      `3. Do the smallest first step today, then the next.\n\n` +
      `Send it again once the live voice is connected for the full build.`;
  return {
    text: `**Local mode** — the live AI voice is not connected right now, so this is Olympus answering on-device, plainly.\n\n${body}${langNote}`,
    local: true,
    note: 'LOCAL MODE — provider key missing or offline, answered on-device',
  };
}
