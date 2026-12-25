// tests/browsers-castle-address.test.mjs — Browser's Castle fix
// (Merlin Dec 25 2026 footage: Google 401 framed, canada.ca blank
// white, address bar squeezed to "https:", STATS orb on tabs).
import assert from "node:assert";
import { readFileSync } from "node:fs";
import {
  resolveAddress,
  frameRefusingUrl,
  parseSearchResults,
  parseBingResults,
} from "../lib/browsers-castle/address.js";

let pass = 0;
const check = (name, fn) => {
  fn();
  pass += 1;
  console.log("ok -", name);
};

check("bare host is an address", () => {
  assert.deepEqual(resolveAddress("canada.ca"), { kind: "url", url: "https://canada.ca/" });
  assert.deepEqual(resolveAddress("example.com"), { kind: "url", url: "https://example.com/" });
});

check("host with path/query/hash keeps them (old regex searched instead)", () => {
  const r = resolveAddress("youtube.com/watch?v=abc&t=4#x");
  assert.equal(r.kind, "url");
  assert.equal(r.url, "https://youtube.com/watch?v=abc&t=4#x");
});

check("full URL kept as typed", () => {
  assert.deepEqual(resolveAddress("http://example.com/a?b=c"), {
    kind: "url",
    url: "http://example.com/a?b=c",
  });
});

check("phrases and single words are searches, never framed Google", () => {
  assert.deepEqual(resolveAddress("canada weather"), { kind: "search", query: "canada weather" });
  assert.deepEqual(resolveAddress("weather"), { kind: "search", query: "weather" });
  assert.equal(resolveAddress(""), null);
  assert.equal(resolveAddress("   "), null);
});

check("frame refusers named from the footage and headers", () => {
  assert.equal(frameRefusingUrl("https://www.google.com/search?q=x"), true);
  assert.equal(frameRefusingUrl("https://canada.ca/"), true);
  assert.equal(frameRefusingUrl("https://www.facebook.com/"), true);
  assert.equal(frameRefusingUrl("https://en.wikipedia.org/wiki/Test"), true);
  assert.equal(frameRefusingUrl("https://github.com/highland88999-commits"), true);
});

check("frameable sites and youtube embeds pass", () => {
  assert.equal(frameRefusingUrl("https://example.com/"), false);
  assert.equal(frameRefusingUrl("https://olympusverse.com/hub"), false);
  assert.equal(frameRefusingUrl("https://www.youtube.com/embed/abc"), false);
  assert.equal(frameRefusingUrl("https://www.youtube.com/watch?v=abc"), true);
  assert.equal(frameRefusingUrl("not a url"), false);
});

check("search results parse with unwrapped urls and snippets", () => {
  const html = `
    <a rel="nofollow" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fweather.gc.ca%2Fcanada_e.html&amp;rut=abc" class='result-link'>Canadian Weather</a>
    <td class='result-snippet'>Current conditions &amp; forecasts.</td>
    <a rel="nofollow" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2F&amp;rut=def" class='result-link'>Example</a>
    <td class='result-snippet'>An example site.</td>`;
  const results = parseSearchResults(html);
  assert.equal(results.length, 2);
  assert.equal(results[0].url, "https://weather.gc.ca/canada_e.html");
  assert.equal(results[0].title, "Canadian Weather");
  assert.equal(results[0].snippet, "Current conditions & forecasts.");
  assert.equal(results[1].url, "https://example.com/");
});

check("page wires castle search, refuser fallback, wide address row", () => {
  const page = readFileSync(new URL("../app/browsers-castle/page.jsx", import.meta.url), "utf8");
  assert.ok(page.includes("/api/browsers-castle/search?q="), "castle search route called");
  assert.ok(!page.includes("google.com/search"), "no framed Google search left");
  assert.ok(page.includes("frameRefusingUrl(target)"), "refusers checked before framing");
  assert.ok(page.includes("paddingLeft: 56"), "header clear of mail orb");
  assert.ok(page.includes("Open this page in a new tab"), "external escape in toolbar");
  const route = readFileSync(
    new URL("../app/api/browsers-castle/search/route.js", import.meta.url),
    "utf8"
  );
  assert.ok(route.includes("parseSearchResults"), "route parses results");
  assert.ok(!/^export const (?!GET|dynamic|revalidate)/m.test(route), "route exports handlers only");
});

check("STATS orb hidden on the castle tool page", () => {
  const hud = readFileSync(new URL("../components/vitals/VitalsHud.jsx", import.meta.url), "utf8");
  assert.ok(hud.includes("'/browsers-castle'"), "browsers-castle in hidden prefixes");
});

check("bing fallback results parse", () => {
  const html = `<li class="b_algo" data-id iid=SERP.1><div class="b_tpcn"><a class="tilk" aria-label="weather.gc.ca" href="https://weather.gc.ca/canada_e.html" h="ID=SERP,1"><div></div></a></div><h2>Canadian <strong>Weather</strong></h2><div class="b_caption"><p class="b_lineclamp3">Forecasts &amp; alerts.</p></div></li>`;
  const results = parseBingResults(html);
  assert.equal(results.length, 1);
  assert.equal(results[0].title, "Canadian Weather");
  assert.equal(results[0].url, "https://weather.gc.ca/canada_e.html");
  assert.equal(results[0].snippet, "Forecasts & alerts.");
});

console.log(`browsers-castle-address PASS ${pass}`);
