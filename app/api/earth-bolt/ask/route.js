// app/api/earth-bolt/ask/route.js
//
// Bolt's mind — ask the living Earth-bolt anything.
//
//   POST /api/earth-bolt/ask { question }
//     -> { answer, logged } — or an honest error.
//
// The Gemini wiring is the house module (lib/artemis/server.js):
// geminiGenerate + requireGeminiKey, model gemini-3.8-flash. The
// question is validated by lib/earth-bolt/ask.js (pure, tested).
// Signed-in only (getUserFromRequest, same as the artemis routes).
// The answer is logged best-effort to public.earth_bolt_qa through
// the service-role client — the table is staged in
// supabase/earth-bolt-qa.sql (NOT RUN); until it runs, the route
// still answers and reports logged: false instead of failing.
//
// Route exports ONLY the handlers and route config — no other
// exported const (a stray export breaks the Next route type check
// on both Vercel projects). Node-importable for plain `node` tests
// (relative imports, global Response instead of a top-level
// next/server import — next/server does not resolve under plain Node).
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import {
  getUserFromRequest,
  getAdminClient,
  requireGeminiKey,
  geminiGenerate,
} from '../../../../lib/artemis/server.js';
import {
  validateQuestion,
  buildSystemPrompt,
} from '../../../../lib/earth-bolt/ask.js';

const AI_UNAVAILABLE_MESSAGE = "Bolt's mind is unavailable right now.";

// Best-effort Q&A log. Never throws, never fails the answer: false
// when the admin client is not configured or the table is not there
// yet (the staged SQL has not run).
async function logQuestion(userId, question, answer) {
  try {
    const admin = await getAdminClient();
    if (!admin) return false;
    const { error } = await admin
      .from('earth_bolt_qa')
      .insert([{ user_id: userId, question, answer }]);
    return !error;
  } catch {
    return false;
  }
}

export async function POST(request) {
  const auth = await getUserFromRequest(request);
  if (auth.error) {
    return Response.json({ error: auth.error }, { status: auth.status || 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'bad json' }, { status: 400 });
  }

  const checked = validateQuestion(body && body.question);
  if (!checked.ok) {
    return Response.json({ error: checked.error }, { status: 400 });
  }

  let key;
  try {
    key = requireGeminiKey();
  } catch {
    return Response.json(
      { error: AI_UNAVAILABLE_MESSAGE, aiUnavailable: true },
      { status: 503 },
    );
  }

  let answer = '';
  try {
    answer = await geminiGenerate(key, buildSystemPrompt(), checked.question);
  } catch {
    return Response.json(
      { error: AI_UNAVAILABLE_MESSAGE, aiUnavailable: true },
      { status: 502 },
    );
  }
  answer = String(answer || '').trim();
  if (!answer) {
    return Response.json(
      { error: AI_UNAVAILABLE_MESSAGE, aiUnavailable: true },
      { status: 502 },
    );
  }

  const logged = await logQuestion(auth.user.id, checked.question, answer);
  return Response.json({ answer, logged });
}
