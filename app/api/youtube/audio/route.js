// app/api/youtube/audio/route.js
// POST /api/youtube/audio { videoId } — also GET ?v=<videoId>.
// Returns the direct audio-stream URL YouTube itself serves for the
// video, so the phone's own <audio> element can play it (background +
// lock-screen controls) instead of the YouTube iframe, which iOS
// suspends the moment the app backgrounds or the phone locks.
//
// STREAMING, not downloading: no file is ever written, stored, or
// re-hosted, and this route proxies NO bytes — it only returns a URL.
// The resolver lives in lib/music/youtube-audio.js (a route module
// may ONLY export handlers + config — extra exports fail the Next
// build's route type check). See that file for the honest ToS note.

import { resolveYoutubeAudioStream } from '../../../../lib/music/youtube-audio.js';

export const dynamic = 'force-dynamic';

function errorJson(reason, status) {
  return Response.json({ error: reason }, { status });
}

function readVideoId(req, body) {
  if (body && typeof body.videoId === 'string' && body.videoId) return body.videoId;
  try {
    const url = new URL(req.url);
    const v = url.searchParams.get('v');
    if (v) return v;
  } catch {}
  return '';
}

async function handle(req, body) {
  const videoId = readVideoId(req, body);
  if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
    return errorJson('videoId must be an 11-character YouTube video id', 400);
  }
  const result = await resolveYoutubeAudioStream(videoId);
  if (result.error) return errorJson(result.error, result.status);
  return Response.json(result);
}

export async function POST(req) {
  let body = null;
  try {
    body = await req.json();
  } catch {
    return errorJson('request body must be JSON with a videoId', 400);
  }
  return handle(req, body);
}

export async function GET(req) {
  return handle(req, null);
}
