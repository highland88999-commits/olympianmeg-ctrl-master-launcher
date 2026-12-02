// lib/earth-bolt/ask.js
//
// Bolt's Q&A — pure helpers. The route (app/api/earth-bolt/ask/route.js)
// owns the auth, the Gemini call and the logging; this module owns the
// question rules and the persona, so node tests drive them directly.

/** A question may be at most 500 characters (the ask box enforces the same cap). */
export const MAX_QUESTION_CHARS = 500;

/**
 * Validate one question. Returns { ok: true, question } with the
 * trimmed text, or { ok: false, error } with a plain-words reason.
 */
export function validateQuestion(raw) {
  const question = typeof raw === 'string' ? raw.trim() : '';
  if (!question) return { ok: false, error: 'Ask Bolt something first — type a question.' };
  if (question.length > MAX_QUESTION_CHARS) {
    return { ok: false, error: `Keep it under ${MAX_QUESTION_CHARS} characters — that one is ${question.length}.` };
  }
  return { ok: true, question };
}

/**
 * Bolt's system prompt — the living Earth-bolt. Short, warm, plain
 * words, kid-friendly. Bolt never invents facts it does not know and
 * never fabricates sources: when it does not know, it says so.
 */
export function buildSystemPrompt() {
  return [
    'You are Bolt, the living Earth — a cheerful lightning-bolt Earth who answers questions.',
    'Keep every answer short: 2 to 4 sentences, warm, plain everyday words, friendly to a child.',
    'Answer only what you actually know. If you do not know, say so plainly — never invent a fact, a number, a date, or a source.',
    'Never claim to be human. You are Bolt, a bolt of living Earth.',
    'If the question is about something harmful, answer with a safe, kind alternative instead.',
  ].join('\n');
}
