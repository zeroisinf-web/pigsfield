import assert from "node:assert/strict";
import test from "node:test";

import { handleNcert, ncertTarget } from "../worker/ncert.mjs";

const PDF = new TextEncoder().encode("%PDF-1.4\n" + "x".repeat(2048));

/** A fetch stand-in that answers from a function and records what was asked for. */
function stubFetch(answer) {
  const asked = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;
    asked.push({ url, init });
    const response = await answer(url, init);
    return response;
  };
  return asked;
}

function ncertRequest(path, init = {}, env = {}) {
  const url = new URL(`https://pigsfield.com/api/ncert?p=${encodeURIComponent(path)}`);
  return [new Request(url, { method: "GET", ...init }), env, url];
}

/** A Response whose url reads as the one it was fetched from, as a real fetch sets it. */
function upstream(body, init, url) {
  const response = new Response(body, init);
  Object.defineProperty(response, "url", { value: url });
  return response;
}

const realFetch = globalThis.fetch;
test.afterEach(() => { globalThis.fetch = realFetch; });

test("only NCERT file paths are accepted, in NCERT's own spelling", () => {
  for (const [path, href] of [
    ["textbook/pdf/fesc101.pdf", "https://ncert.nic.in/textbook/pdf/fesc101.pdf"],
    ["textbook/pdf/fecu1cc.jpg", "https://ncert.nic.in/textbook/pdf/fecu1cc.jpg"],
    // Real catalog names: spaces, apostrophes, "&", en dashes and a curly quote.
    ["pdf/publication/journalsandperiodicals/schoolscience/School Science_December 2016.pdf", "https://ncert.nic.in/pdf/publication/journalsandperiodicals/schoolscience/School%20Science_December%202016.pdf"],
    ["images/Special_Modules/KIS_10-01M&S.jpg", "https://ncert.nic.in/images/Special_Modules/KIS_10-01M&S.jpg"],
    ["dee/pdf/barkha/eng/Mili’sHair.pdf", "https://ncert.nic.in/dee/pdf/barkha/eng/Mili%E2%80%99sHair.pdf"],
    ["pdf/publication/otherpublications/Learning_Outcomes–Hindi.pdf", "https://ncert.nic.in/pdf/publication/otherpublications/Learning_Outcomes%E2%80%93Hindi.pdf"]
  ]) {
    const target = ncertTarget(path);
    assert.ok(target, `${path} must be accepted`);
    assert.equal(target.url.href, href);
  }

  for (const rejected of [
    "",
    "textbook/pdf/fesc101.html",            // not a library file type
    "textbook/pdf/fesc101.svg",             // a document, not an image
    "textbook/pdf/fesc101.zip",             // the whole-book ZIP is linked, not proxied
    "/textbook/pdf/fesc101.pdf",            // absolute path
    "//evil.example/x.pdf",                 // protocol-relative
    "https://evil.example/x.pdf",           // another host
    "javascript:alert(1)//.pdf",            // another scheme
    "textbook/../../etc/passwd.pdf",        // traversal
    "textbook/%2e%2e/%2e%2e/x.pdf",         // encoded traversal
    "textbook/%2fevil.pdf",                 // encoded slash
    "textbook/pdf/x.pdf?u=https://evil.example", // query
    "textbook/pdf/x.pdf#.pdf",              // fragment
    "textbook/pdf/x\u0000.pdf",             // control character
    "textbook\\pdf\\x.pdf",                 // backslashes
    "a".repeat(420) + ".pdf"                // unbounded
  ]) {
    assert.equal(ncertTarget(rejected), null, `${JSON.stringify(rejected.slice(0, 60))} must be rejected`);
  }
});

test("a chapter streams back same-origin with its length and long cache life", async () => {
  const asked = stubFetch((url) => upstream(PDF, {
    status: 200,
    headers: { "Content-Type": "application/pdf", "Content-Length": String(PDF.byteLength) }
  }, url));
  const response = await handleNcert(...ncertRequest("textbook/pdf/fesc101.pdf"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Content-Type"), "application/pdf");
  assert.equal(response.headers.get("Content-Length"), String(PDF.byteLength));
  assert.match(response.headers.get("Cache-Control"), /max-age=2592000/);
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("Cross-Origin-Resource-Policy"), "same-origin");
  assert.match(response.headers.get("Content-Security-Policy"), /sandbox/);
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), PDF);

  assert.equal(asked.length, 1);
  assert.equal(asked[0].url, "https://ncert.nic.in/textbook/pdf/fesc101.pdf");
  assert.equal(asked[0].init.cf.cacheEverything, true, "NCERT is asked once per file, then the edge cache answers");
  assert.equal(asked[0].init.cf.cacheTtlByStatus["500-599"], 0, "an NCERT outage is never cached");
});

test("NCERT's HTML 'not found' page is a miss, not a PDF", async () => {
  stubFetch((url) => upstream("<html>Page not found</html>", { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }, url));
  const response = await handleNcert(...ncertRequest("textbook/pdf/zzzz99.pdf"));
  assert.equal(response.status, 404);
  assert.equal(await response.text(), "");
  assert.match(response.headers.get("Cache-Control"), /max-age=3600/);
});

test("a cover must be an image and a chapter must be a PDF", async () => {
  stubFetch((url) => upstream(PDF, { status: 200, headers: { "Content-Type": "application/pdf" } }, url));
  assert.equal((await handleNcert(...ncertRequest("textbook/pdf/fecu1cc.jpg"))).status, 404);

  stubFetch((url) => upstream(PDF, { status: 200, headers: { "Content-Type": "application/octet-stream" } }, url));
  const generic = await handleNcert(...ncertRequest("textbook/pdf/fesc101.pdf"));
  assert.equal(generic.status, 200, "a generic binary type is trusted by extension");
  assert.equal(generic.headers.get("Content-Type"), "application/pdf");
});

test("a redirect that leaves ncert.nic.in is refused", async () => {
  stubFetch(() => upstream(PDF, { status: 200, headers: { "Content-Type": "application/pdf" } }, "https://evil.example/x.pdf"));
  assert.equal((await handleNcert(...ncertRequest("textbook/pdf/fesc101.pdf"))).status, 404);
});

test("NCERT being down answers 502 and a missing file 404, never cached long", async () => {
  stubFetch(() => { throw new TypeError("network"); });
  const down = await handleNcert(...ncertRequest("textbook/pdf/fesc101.pdf"));
  assert.equal(down.status, 502);

  stubFetch((url) => upstream("busy", { status: 503 }, url));
  assert.equal((await handleNcert(...ncertRequest("textbook/pdf/fesc101.pdf"))).status, 502);

  stubFetch((url) => upstream("gone", { status: 404, headers: { "Content-Type": "text/html" } }, url));
  const missing = await handleNcert(...ncertRequest("textbook/pdf/fesc101.pdf"));
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get("Cache-Control"), /max-age=3600/);
});

test("bad input is refused before NCERT is contacted", async () => {
  const asked = stubFetch(() => { throw new Error("must not fetch"); });
  assert.equal((await handleNcert(...ncertRequest("../secret.pdf"))).status, 400);
  assert.equal((await handleNcert(...ncertRequest("textbook/pdf/fesc101.pdf", { method: "POST" }))).status, 405);
  assert.equal(asked.length, 0);
});

test("one address is rate limited before NCERT is contacted", async () => {
  const asked = stubFetch(() => { throw new Error("must not fetch"); });
  const env = { NCERT_IP_RATE_LIMITER: { limit: async ({ key }) => ({ success: key !== "203.0.113.9" }) } };
  const response = await handleNcert(...ncertRequest("textbook/pdf/fesc101.pdf", { headers: { "CF-Connecting-IP": "203.0.113.9" } }, env));
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(asked.length, 0);
});

test("an oversized file is refused, and HEAD carries no body", async () => {
  stubFetch((url) => upstream(PDF, { status: 200, headers: { "Content-Type": "application/pdf", "Content-Length": String(500 * 1024 * 1024) } }, url));
  assert.equal((await handleNcert(...ncertRequest("textbook/pdf/fesc101.pdf"))).status, 413);

  stubFetch((url) => upstream(PDF, { status: 200, headers: { "Content-Type": "application/pdf", "Content-Length": String(PDF.byteLength) } }, url));
  const head = await handleNcert(...ncertRequest("textbook/pdf/fesc101.pdf", { method: "HEAD" }));
  assert.equal(head.status, 200);
  assert.equal(head.headers.get("Content-Length"), String(PDF.byteLength));
  assert.equal(head.body, null);
});

test("the route is wired into the Worker", async () => {
  const { readFile } = await import("node:fs/promises");
  const worker = await readFile(new URL("../worker/index.mjs", import.meta.url), "utf8");
  assert.match(worker, /url\.pathname === "\/api\/ncert"\) return handleNcert\(request, env, url\)/);
  const wrangler = await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  assert.match(wrangler, /"name": "NCERT_IP_RATE_LIMITER"/);
});

test("site-wide search indexes NCERT textbooks and collections into /ncert/", async () => {
  const { readFileSync } = await import("node:fs");
  const vm = await import("node:vm");
  const site = readFileSync(new URL("../js/site.js", import.meta.url), "utf8");
  const ncertData = readFileSync(new URL("../js/data/ncert.js", import.meta.url), "utf8");

  const start = site.indexOf("  function loadData(key) {");
  const end = site.indexOf("\n  function renderSearchResults(", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);

  const ctx = vm.createContext({
    window: {},
    PF: { path: (key) => (key === "ncert" ? "/ncert/" : `/${key}/`), slug: (s) => String(s).toLowerCase() },
    dataScripts: { ncert: "js/data/ncert.js" },
    dataPages: {},
    topicRoutes: {},
    dataLabels: {},
    loadScript: () => Promise.resolve()
  });
  new vm.Script(ncertData).runInContext(ctx);
  new vm.Script(`const { PF, dataScripts, dataPages, topicRoutes, dataLabels, loadScript } = globalThis;\n${site.slice(start, end)}\nglobalThis.searchApi = { loadData, ncertSearchEntries, searchEntries };`).runInContext(ctx);

  const loaded = await ctx.searchApi.loadData("ncert");
  assert.equal(loaded, ctx.window.PF_NCERT);
  const entries = ctx.searchApi.ncertSearchEntries(loaded);
  assert.ok(entries.length > 1300, "should index every unique book plus collections and sections");

  const physics = ctx.searchApi.searchEntries("ncert physics", entries);
  assert.ok(physics.some((item) => item.section === "NCERT Library" && item.url.includes("/ncert/?class=11&book=")), "NCERT physics query finds Class 11 Physics");

  const class6Science = ctx.searchApi.searchEntries("class 6 science", entries);
  assert.ok(class6Science.some((item) => /Curiosity|Jigyasa/i.test(item.title) && item.url.includes("/ncert/?class=6&book=")), "class 6 science finds Class 6 textbook");

  const chandrayaan = ctx.searchApi.searchEntries("chandrayaan", entries);
  assert.ok(chandrayaan.some((item) => item.url.includes("/ncert/?collection=modules")), "collection queries find the matching NCERT section");
});

test("exam pages point NCERT books links to /ncert/ and feature the roadmap callout", async () => {
  const { readFileSync } = await import("node:fs");
  const roadmap = readFileSync(new URL("../exams/ncert-books-for-upsc-ras-ssc/index.html", import.meta.url), "utf8");
  assert.match(roadmap, /<article class="syllabus-item exam-callout" data-featured>[\s\S]*?NCERT Library[\s\S]*?href="\/ncert\/"/);
  assert.doesNotMatch(roadmap, /ncert\.nic\.in\/textbook\.php|\[Standard Books\]/);

  for (const file of ["../exams/index.html", "../exams/upsc/index.html", "../exams/ras/index.html"]) {
    const html = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.match(html, /class="link-button source-internal source-brand-document" href="\/ncert\/"/, `${file} must point NCERT books to /ncert/`);
    assert.doesNotMatch(html, /https:\/\/(?:www\.)?ncert\.nic\.in\/textbook\.php/, `${file} must not send learners off-site for NCERT textbooks`);
  }
});
