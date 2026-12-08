import assert from "node:assert/strict";
import test from "node:test";

import { handleNcert, ncertRange, ncertTarget } from "../worker/ncert.mjs";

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

const DIKSHA_FILES = "https://files.odev.oci.diksha.gov.in/ntp-content-production/";

test("RSCERT books are read from DIKSHA's file store, and only in its one path shape", () => {
  for (const [path, href] of [
    ["diksha:content/assets/do_31429542814681497613783/1_nanhe_kadam_bhag_1.pdf", `${DIKSHA_FILES}content/assets/do_31429542814681497613783/1_nanhe_kadam_bhag_1.pdf`],
    ["diksha:content/do_3139737150158192641275/artifact/cover.png", `${DIKSHA_FILES}content/do_3139737150158192641275/artifact/cover.png`],
    ["diksha:collection/do_31429542814681497613783/artifact/cover.jpg", `${DIKSHA_FILES}collection/do_31429542814681497613783/artifact/cover.jpg`]
  ]) {
    const target = ncertTarget(path);
    assert.ok(target, `${path} must be accepted`);
    assert.equal(target.url.href, href);
    assert.equal(target.origin, "https://files.odev.oci.diksha.gov.in");
  }

  for (const rejected of [
    "rbse:books-2019/books-2026/cls9/it.pdf",            // RBSE's books are linked, never fetched
    "diksha:",
    "diksha:content/assets/abc/x.pdf",                   // not a DIKSHA id
    "diksha:content/assets/do_1/sub/x.pdf",              // deeper than DIKSHA's folders
    "diksha:content/assets/do_1/../../../x.pdf",         // traversal
    "diksha:content/assets/do_1/%2e%2e/x.pdf",           // encoded traversal
    "diksha:content/assets/do_1/x.html",                 // not a PDF
    "diksha:content/do_1/artifact/x.pdf",                // an artifact is a cover image
    "diksha:content/assets/do_1/x.pdf?u=https://evil.example",
    "diksha:https://evil.example/content/assets/do_1/x.pdf",
    "diksha://evil.example/content/assets/do_1/x.pdf",
    "DIKSHA:content/assets/do_1/x.pdf"                   // the prefix is exact, and no NCERT path either
  ]) {
    assert.equal(ncertTarget(rejected), null, `${JSON.stringify(rejected)} must be rejected`);
  }
});

test("every file in the Rajasthan catalogue passes the route; RBSE's stay links", async () => {
  const { readFileSync } = await import("node:fs");
  const vm = await import("node:vm");
  const ctx = vm.createContext({ window: {} });
  new vm.Script(readFileSync(new URL("../js/data/rajasthan.js", import.meta.url), "utf8")).runInContext(ctx);
  const { books, files } = ctx.window.PF_RAJASTHAN;
  assert.ok(books.length >= 100, "RSCERT's DIKSHA books and RBSE's list are both there");
  // js/ncert.js spells DIKSHA files this way (rjFile).
  const asked = (file) => `diksha:${file.replace(/^a\//, "content/assets/")}`;
  let dikshaFiles = 0;
  for (const [code, , , , , cover, items, extras, source] of books) {
    // Covers are Pigsfield's own WebP files (tools/rajasthan-covers.py); RBSE publishes none.
    if (source === "rbse") assert.equal(cover, "", `${code}: RBSE books have the drawn cover`);
    else {
      const file = readFileSync(new URL(`../${cover.replace(/\?v=\w+$/, "")}`, import.meta.url));
      assert.match(cover, /^assets\/rajasthan\/\w+\.webp(\?v=\w+)?$/, `${code}: cover path`);
      assert.equal(file.subarray(8, 12).toString(), "WEBP", `${code}: cover is a WebP`);
    }
    for (const [, file] of [...items, ...extras]) {
      if (source === "rbse") {
        assert.match(file, /^rbse:books-2019\/books-20\d\d\/[\w]+\/[\w.-]+\.pdf$/i, `${code}: ${file}`);
        assert.equal(ncertTarget(file), null, `${code}: RBSE files are not proxied`);
      } else {
        assert.ok(ncertTarget(asked(file)), `${code}: ${file} must pass /api/ncert`);
        dikshaFiles++;
      }
    }
  }
  assert.ok(dikshaFiles > 280, "lessons, whole books and guides");
  assert.equal(files.diksha, DIKSHA_FILES);
});

test("a DIKSHA file streams back, and a redirect off DIKSHA's host is refused", async () => {
  const path = "diksha:content/assets/do_31429542814681497613783/lesson.pdf";
  const asked = stubFetch((url) => upstream(PDF, { status: 200, headers: { "Content-Type": "application/pdf" } }, url));
  const response = await handleNcert(...ncertRequest(path));
  assert.equal(response.status, 200);
  assert.equal(asked[0].url, `${DIKSHA_FILES}content/assets/do_31429542814681497613783/lesson.pdf`);
  assert.equal(asked[0].init.headers["User-Agent"], undefined, "the route sends no borrowed browser identity");

  stubFetch(() => upstream(PDF, { status: 200, headers: { "Content-Type": "application/pdf" } }, "https://ncert.nic.in/textbook/pdf/x.pdf"));
  assert.equal((await handleNcert(...ncertRequest(path))).status, 404);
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
  new vm.Script(`const { PF, dataScripts, dataPages, topicRoutes, dataLabels, loadScript } = globalThis;\n${site.slice(start, end)}\nglobalThis.searchApi = { loadData, ncertSearchEntries, rajasthanSearchEntries, searchEntries };`).runInContext(ctx);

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

  new vm.Script(readFileSync(new URL("../js/data/rajasthan.js", import.meta.url), "utf8")).runInContext(ctx);
  const rajasthan = ctx.searchApi.rajasthanSearchEntries(await ctx.searchApi.loadData("rajasthan"));
  assert.equal(rajasthan.length, ctx.window.PF_RAJASTHAN.books.length);
  const find = (query) => ctx.searchApi.searchEntries(query, rajasthan);
  assert.ok(find("rajasthan ko jano").some((item) => item.title.startsWith("Rajasthan Ko Jano, Part 1 · Class 9") && /\/ncert\/\?shelf=rajasthan&book=rb9/.test(item.url)));
  assert.ok(find("hamara rajasthan class 6").some((item) => item.title.includes("हमारा राजस्थान") && item.description.endsWith("RSCERT")));
  assert.ok(find("nanhe kadam").length >= 2, "a romanised title finds the Hindi book");
});

test("exam pages point NCERT books links to /ncert/ and feature the roadmap callout", async () => {
  const { readFileSync } = await import("node:fs");
  const roadmap = readFileSync(new URL("../exams/ncert-books-for-upsc-ras-ssc/index.html", import.meta.url), "utf8");
  assert.match(roadmap, /<article class="syllabus-item exam-callout" data-featured>[\s\S]*?NCERT Library[\s\S]*?href="\/ncert\/\?class=6-12"[\s\S]*?href="\/ncert\/\?shelf=rajasthan"/);
  assert.doesNotMatch(roadmap, /ncert\.nic\.in\/textbook\.php|\[Standard Books\]/);

  for (const file of ["../exams/index.html", "../exams/upsc/index.html", "../exams/ras/index.html"]) {
    const html = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.match(html, /class="link-button source-internal source-brand-document" href="\/ncert\/"/, `${file} must point NCERT books to /ncert/`);
    assert.doesNotMatch(html, /https:\/\/(?:www\.)?ncert\.nic\.in\/textbook\.php/, `${file} must not send learners off-site for NCERT textbooks`);
  }
});

test("PDF byte-range requests validate strictly, forward 206, and reject non-PDF or HTML", async () => {
  assert.equal(ncertRange("bytes=0-1023", "pdf"), "bytes=0-1023");
  assert.equal(ncertRange("bytes=-65536", "pdf"), "bytes=-65536");
  assert.equal(ncertRange("bytes=1024-", "pdf"), "bytes=1024-");
  assert.equal(ncertRange("bytes=0-1023", "jpg"), "");
  assert.equal(ncertRange("bytes=0-10, 20-30", "pdf"), "");
  assert.equal(ncertRange("bytes=200-100", "pdf"), "");

  const chunk = PDF.slice(0, 512);
  const asked = stubFetch((url) => upstream(chunk, {
    status: 206,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(chunk.byteLength),
      "Content-Range": `bytes 0-511/${PDF.byteLength}`
    }
  }, url));
  const partial = await handleNcert(...ncertRequest("textbook/pdf/fecu101.pdf", {
    headers: { Range: "bytes=0-511" }
  }));
  assert.equal(partial.status, 206);
  assert.equal(partial.headers.get("Accept-Ranges"), "bytes");
  assert.equal(partial.headers.get("Content-Range"), `bytes 0-511/${PDF.byteLength}`);
  assert.equal(asked[0].init.headers.Range, "bytes=0-511");
  assert.deepEqual(new Uint8Array(await partial.arrayBuffer()), chunk);

  stubFetch((url) => upstream("<html>Missing</html>", {
    status: 206,
    headers: { "Content-Type": "text/html", "Content-Range": "bytes 0-19/100" }
  }, url));
  assert.equal((await handleNcert(...ncertRequest("textbook/pdf/zzzz99.pdf", {
    headers: { Range: "bytes=0-19" }
  }))).status, 404);

  const coverAsked = stubFetch((url) => upstream(new Uint8Array([0xff, 0xd8, 0xff]), {
    status: 200,
    headers: { "Content-Type": "image/jpeg" }
  }, url));
  const cover = await handleNcert(...ncertRequest("textbook/pdf/fecu1cc.jpg", {
    headers: { Range: "bytes=0-10" }
  }));
  assert.equal(cover.status, 200);
  assert.equal(cover.headers.get("Accept-Ranges"), null);
  assert.equal(coverAsked[0].init.headers.Range, undefined);

  stubFetch((url) => upstream(null, {
    status: 416,
    headers: { "Content-Range": "bytes */1000" }
  }, url));
  const oob = await handleNcert(...ncertRequest("textbook/pdf/fecu101.pdf", {
    headers: { Range: "bytes=99999-100000" }
  }));
  assert.equal(oob.status, 416);
  assert.equal(oob.headers.get("Content-Range"), "bytes */1000");
});

test("reader progressive loader hands off slow streams via Range and resumes short reads", async () => {
  const { readFileSync } = await import("node:fs");
  const vm = await import("node:vm");
  const src = readFileSync(new URL("../js/ncert.js", import.meta.url), "utf8");
  const start = src.indexOf("  const STALL_MS = ");
  const end = src.indexOf("\n  async function fetchPdf(", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);

  const fullPdf = new Uint8Array(640 * 1024);
  fullPdf.set(new TextEncoder().encode("%PDF-1.4\n"), 0);
  for (let i = 32; i < fullPdf.byteLength; i++) fullPdf[i] = i & 0xff;
  fullPdf[fullPdf.byteLength - 1] = 0x5a;

  let controllerDropped = false;
  let rangeHits = 0;
  let resumeHits = 0;
  class FakeRangeTransport {
    constructor(len, init) { this.len = len; this.init = init; this.prog = []; this.ranges = []; this.done = false; }
    onDataRange(begin, chunk) { this.ranges.push([begin, chunk.byteLength]); }
    onDataProgressiveRead(chunk) { this.prog.push(chunk); }
    onDataProgressiveDone() { this.done = true; }
    abort() {}
  }

  const fakeFetch = async (url, init = {}) => {
    const range = init.headers && init.headers.Range;
    if (range) {
      const m = /^bytes=(\d+)-(\d+)$/.exec(range);
      const a = Number(m[1]), b = Number(m[2]);
      const slice = fullPdf.slice(a, b + 1);
      // Tail/suffix resume (> 300KB length) vs targeted range request
      if (slice.byteLength > 300 * 1024) resumeHits++;
      else rangeHits++;
      return new Response(slice, {
        status: 206,
        headers: {
          "Content-Type": "application/pdf",
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes ${a}-${b}/${fullPdf.byteLength}`,
          "Content-Length": String(slice.byteLength)
        }
      });
    }
    // Slow primary stream that stalls partway once at 200 KB (< 65% after 900ms, simulating slow NCERT drop)
    const body = new ReadableStream({
      async start(ctrl) {
        const chunk1 = fullPdf.slice(0, 64 * 1024);
        ctrl.enqueue(chunk1);
        await new Promise((r) => setTimeout(r, 980));
        const chunk2 = fullPdf.slice(64 * 1024, 200 * 1024);
        ctrl.enqueue(chunk2);
        controllerDropped = true;
        ctrl.error(new TypeError("network error mid-stream"));
      }
    });
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Accept-Ranges": "bytes",
        "Content-Length": String(fullPdf.byteLength)
      }
    });
  };

  const ctx = vm.createContext({
    fetch: fakeFetch,
    AbortController,
    Uint8Array,
    Response,
    ReadableStream,
    setTimeout,
    clearTimeout,
    queueMicrotask,
    Promise,
    Error,
    Math,
    Number,
    String,
    Set,
    Map,
    apiUrl: (p) => `https://pigsfield.com/api/ncert?p=${encodeURIComponent(p)}`,
    loadPdfjs: async () => ({ lib: { PDFDataRangeTransport: FakeRangeTransport }, wasmUrl: "" })
  });
  new vm.Script(`${src.slice(start, end)}\nglobalThis.api = { openChapterSource };`).runInContext(ctx);

  let completed = null;
  let settledDone;
  const donePromise = new Promise((r) => { settledDone = r; });
  const source = await ctx.api.openChapterSource("textbook/pdf/slow.pdf", {
    onProgress: () => {},
    onComplete: (bytes) => { completed = bytes; settledDone(); }
  });

  assert.ok(source.transport, "slow chapter (>900ms & >512KiB) must open progressively via RangeTransport");
  assert.equal(source.total, fullPdf.byteLength);
  // Request the PDF trailer range immediately while stream is still dropping/resuming!
  await source.transport.requestDataRange(fullPdf.byteLength - 8192, fullPdf.byteLength);
  await donePromise;

  assert.ok(controllerDropped, "primary stream dropped early at 160KB");
  assert.ok(resumeHits >= 1, "remaining bytes should resume via Range instead of throwing away 160KB");
  assert.ok(rangeHits >= 1, "requested tail range must be fetched while chapter streams");
  assert.equal(source.transport.done, true);
  assert.equal(source.transport.ranges.length, 1);
  assert.deepEqual(completed, fullPdf, "reassembled background download must match original bytes byte-for-byte");
});

test("reader exposes scroll/book switch on mobile with swipe gesture and flip animation", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync(new URL("../ncert/index.html", import.meta.url), "utf8");
  assert.match(html, /<button class="icon-button" type="button" aria-label="Switch to book view" data-nl-mode>/, "mode toggle must not be hidden by .nl-desk on phones");
  const css = readFileSync(new URL("../css/ncert.css", import.meta.url), "utf8");
  assert.match(css, /\.nl-reader\[data-mode="book"\]:not\(\[data-zoomed="1"\]\) \.nl-stage\s*\{\s*touch-action:\s*pan-y pinch-zoom/);
  assert.match(css, /@keyframes nl-leave-next[\s\S]*rotateY\(/);
  const js = readFileSync(new URL("../js/ncert.js", import.meta.url), "utf8");
  assert.match(js, /lastPointerType === "mouse"/, "touch taps must not flip pages accidentally");
  assert.match(js, /stage\.addEventListener\("pointercancel", endSwipe\)/);
});
