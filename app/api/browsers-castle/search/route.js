// app/api/browsers-castle/search/route.js
// GET /api/browsers-castle/search?q=... -> { ok, query, results }
//
// Castle search (Merlin Dec 25 2026 footage): Google Search
// refuses framing (X-Frame-Options SAMEORIGIN) and rendered its
// 401 error page inside Browser's Castle. Search now runs here
// and the castle renders native results; result links open in
// castle tabs like any other address.
//
// Two sources, DuckDuckGo Lite first and Bing as fallback,
// because either may challenge a server IP (DuckDuckGo answered
// 202 with a challenge page from the build machine Dec 25).
// Honest states only: if neither source answers, the route
// returns 502 and the castle says so — results are never invented.
import { apiGuard } from "@/lib/api-guard";
import { parseSearchResults, parseBingResults } from "@/lib/browsers-castle/address";

const SOURCES = [
  {
    url: (q) => `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(q)}`,
    parse: parseSearchResults,
  },
  {
    url: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
    parse: parseBingResults,
  },
];

export const GET = apiGuard(async function GET(req) {
  const query = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 200);
  if (!query) {
    return Response.json({ ok: false, error: "Type something to search for." }, { status: 400 });
  }
  for (const source of SOURCES) {
    try {
      const upstream = await fetch(source.url(query), {
        headers: {
          "user-agent":
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1",
          accept: "text/html",
        },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      if (!upstream.ok) continue;
      const results = source.parse(await upstream.text(), 10);
      if (results.length > 0) return Response.json({ ok: true, query, results });
    } catch {
      /* try the next source */
    }
  }
  return Response.json(
    { ok: false, error: "Search could not be reached right now. Try again in a moment." },
    { status: 502 }
  );
});
