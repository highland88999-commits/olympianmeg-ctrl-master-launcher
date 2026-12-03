// app/api/greeting-globes/globe/spellcheck/route.js
// POST /api/greeting-globes/globe/spellcheck { text }
//   -> { suggestions: [{ original, suggestion }] }
//   -> { error: 'AI unavailable …' } when Gemini is not connected
//
// The Gemini spell-check for a globe's parchment note (Greeting
// Globes plan §7). Gemini returns corrections as a SUGGESTION LIST —
// each one showing the original and the suggested change — and the
// buyer taps to accept or ignores each one. Nothing is rewritten
// without the buyer's tap. Spelling only, never tone or wording: the
// note keeps the buyer's exact characters until the buyer themself
// changes them. In sympathy / pet-sympathy globes the suggestion list
// is spelling only, never tone or wording changes — nobody's grief
// note gets reworded by a machine (the spell-check prompt is
// spelling-only for every note).
//
// Signed-in only (the spell-check is for the owner writing a note).
// When GEMINI_API_KEY is missing or Gemini cannot answer, the route
// says so in plain words — the note still saves and sends fine
// without it. Spell-check is a helper, never a gate on a globe.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { apiGuard } from '@/lib/api-guard';
import { requireGeminiKey, geminiGenerate } from '@/lib/artemis/server';
import { NOTE_MAX_CHARS, SPELLCHECK_SYSTEM_PROMPT, parseSpellSuggestions } from '@/lib/krampus/custom';

const UNAVAILABLE = 'The spell-checker is not connected right now — your note still saves fine without it.';

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const text = body && typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) return NextResponse.json({ suggestions: [] });
  if (text.length > NOTE_MAX_CHARS) {
    return NextResponse.json({ error: `Keep the note under ${NOTE_MAX_CHARS} characters.` }, { status: 400 });
  }

  let key;
  try {
    key = requireGeminiKey();
  } catch {
    return NextResponse.json({ error: UNAVAILABLE }, { status: 503 });
  }

  let reply;
  try {
    reply = await geminiGenerate(key, SPELLCHECK_SYSTEM_PROMPT, text);
  } catch {
    return NextResponse.json({ error: 'The spell-checker could not answer right now. Try again in a minute — your note still saves fine without it.' }, { status: 503 });
  }
  return NextResponse.json({ suggestions: parseSpellSuggestions(reply) });
});
