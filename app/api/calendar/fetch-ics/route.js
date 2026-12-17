// app/api/calendar/fetch-ics/route.js — fetch a user-pasted .ics link
// server-side. Browsers refuse cross-origin .ics reads (CORS), so the
// calendar's Import-by-URL and provider Refresh come through here.
//   POST { url } -> { ok: true, ics, finalUrl } | { error }
// Signed-in only. https only, private/loopback hosts refused (SSRF
// guard in lib/calendar/prefs), redirects re-checked hop by hop,
// 10s timeout, 2 MB cap, body must look like a calendar.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { normalizeIcsUrl, isBlockedHost } from '@/lib/calendar/prefs';

const MAX_BYTES = 2 * 1024 * 1024;

export const POST = noCache(
  apiGuard(async function POST(req) {
    const auth = await getUserFromRequest(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await req.json().catch(() => null);
    const url = normalizeIcsUrl(body && body.url);
    if (!url) {
      return NextResponse.json(
        { error: 'That does not look like a calendar link. It should start with https:// or webcal://.' },
        { status: 400 }
      );
    }

    let current = url;
    for (let hop = 0; hop <= 3; hop++) {
      let parsed;
      try { parsed = new URL(current); } catch { parsed = null; }
      if (!parsed || parsed.protocol !== 'https:' || isBlockedHost(parsed.hostname)) {
        return NextResponse.json({ error: 'That calendar link points somewhere we cannot fetch.' }, { status: 400 });
      }
      let res;
      try {
        res = await fetch(current, {
          redirect: 'manual',
          signal: AbortSignal.timeout(10000),
          headers: { Accept: 'text/calendar, text/plain, */*' },
        });
      } catch {
        return NextResponse.json(
          { error: 'Could not reach that calendar link. Check the link and try again.' },
          { status: 502 }
        );
      }
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc || hop === 3) {
          return NextResponse.json({ error: 'That calendar link redirected too many times.' }, { status: 502 });
        }
        current = new URL(loc, current).toString();
        continue;
      }
      if (!res.ok) {
        return NextResponse.json(
          { error: `The calendar link answered with an error (${res.status}). It may have expired or been turned off.` },
          { status: 502 }
        );
      }
      const buf = await res.arrayBuffer();
      if (buf.byteLength > MAX_BYTES) {
        return NextResponse.json({ error: 'That calendar file is too large to import (over 2 MB).' }, { status: 413 });
      }
      const ics = new TextDecoder('utf-8').decode(buf);
      if (!ics.includes('BEGIN:VCALENDAR')) {
        return NextResponse.json(
          { error: 'That link did not return a calendar (.ics) file. Copy the iCal/ICS link, not the web page link.' },
          { status: 422 }
        );
      }
      return NextResponse.json({ ok: true, ics, finalUrl: current });
    }
    return NextResponse.json({ error: 'That calendar link redirected too many times.' }, { status: 502 });
  })
);
