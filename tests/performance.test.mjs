import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Size budgets must measure the bytes that actually ship. Git stores text as LF, so a
// CRLF working tree (the Git-for-Windows default) would otherwise inflate every text
// asset by one byte per line and fail these budgets for the wrong reason.
const TEXT_ASSET = /\.(?:css|js|mjs|html|json|txt|xml|svg)$/i;
const normalizeText = (bytes, name) => TEXT_ASSET.test(name)
  ? Buffer.from(bytes.toString("utf8").replace(/\r\n/g, "\n"), "utf8")
  : bytes;
const read = (name) => normalizeText(fs.readFileSync(path.join(ROOT, name)), name);
const readAbsolute = (file) => normalizeText(fs.readFileSync(file), file);
const text = (name) => read(name).toString("utf8");
const kib = (bytes) => `${(bytes / 1024).toFixed(1)} KiB`;
const brotliSize = (buffer) => zlib.brotliCompressSync(buffer, {
  // Quality 6 approximates practical CDN compression and keeps CI feedback fast.
  params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 }
}).length;
const gzipSize = (buffer) => zlib.gzipSync(buffer, { level: 9 }).length;

function withinBudget(file, { raw, gzip, brotli }) {
  const source = read(file);
  assert.ok(source.length <= raw, `${file} is ${kib(source.length)} raw; budget is ${kib(raw)}`);
  const gzipped = gzipSize(source);
  assert.ok(gzipped <= gzip, `${file} is ${kib(gzipped)} gzip; budget is ${kib(gzip)}`);
  const compressed = brotliSize(source);
  assert.ok(compressed <= brotli, `${file} is ${kib(compressed)} Brotli; budget is ${kib(brotli)}`);
}

function localDependencies(htmlFile) {
  const html = text(htmlFile).replace(/<img\b[^>]*\bloading="lazy"[^>]*>/g, "");
  const directory = path.dirname(path.join(ROOT, htmlFile));
  const references = [...html.matchAll(/\b(?:href|src)=(?:"([^"]+)"|'([^']+)')/gi)]
    .map((match) => match[1] || match[2])
    .filter((value) => value && !/^(?:https?:|mailto:|tel:|upi:|#)/i.test(value))
    .map((value) => value.split(/[?#]/, 1)[0])
    // woff2 belongs here: the web font is the single largest asset on every page, and
    // leaving it out meant these budgets never measured it. It is discovered through the
    // <link rel="preload"> in each document head.
    .filter((value) => /\.(?:css|js|png|webp|jpg|jpeg|woff2)$/i.test(value))
    .map((value) => value.startsWith("/") ? path.join(ROOT, value) : path.resolve(directory, value))
    .filter((value) => fs.existsSync(value));
  return [...new Set(references)];
}

test("the navigation shell stays small enough for a fast first visit", () => {
  withinBudget("index.html", { raw: 25 * 1024, gzip: 8 * 1024, brotli: 6 * 1024 });
  // The hub catalogue is gone and its stylesheet went with it — the section and category
  // accordions, their sticky summaries, the three-column resource grid and the generated
  // card artwork, 8.4 KiB of rules that only painted a catalogue the site no longer
  // assembles in the browser. Some of that saving is spent again here, on things a reader
  // sees: the PigBang billboard and its shelves, the menu sidebar, and the three-lane
  // provider buttons on the generated pages.
  withinBudget("css/site.css", { raw: 99 * 1024, gzip: 22 * 1024, brotli: 21 * 1024 });
  // js/site.js carries what js/catalog.js used to carry alone — the source-button
  // vocabulary and the resource-symbol table, now shared with js/watch.js, js/exams-page.js
  // and, at build time, tools/build-topics.mjs — plus the delegated save button the
  // generated pages need, the table that points a search result at the page holding the
  // resource, and the one list of six pillar names that the header, the sidebar and the
  // footer all read.
  // Raw moved 90 -> 91 KiB when Ask AI put a second button in the persistent dock. Its panel
  // and dialog are not here — js/ask-ai.js builds those on first open — so what the shell
  // gained is the button, one loader and a shared uiIcon() that paid for part of it. The
  // gzip and Brotli ceilings are deliberately unchanged: those are the bytes a visitor waits
  // for, and they remain the binding constraint.
  // Raw moved 91 -> 93 KiB for the phone tab bar (four links, a menu button and their
  // icons) and the scroll-direction cue that slims it. Gzip and Brotli stay put.
  // Brotli 24 -> 24.5 KiB for the donation appeal and its Donate-or-Feedback chooser. Ask AI
  // was removed in the same change, which took its dock button and loader out of this file
  // and a 31 KiB client and 15 KiB stylesheet off every visitor who opened it.
  withinBudget("js/site.js", { raw: 93 * 1024, gzip: 26 * 1024, brotli: 24.5 * 1024 });
  // Mukta is the interface face. Latin weights are static subsets (two are preloaded);
  // Devanagari is fetched only when a page paints Hindi, through unicode-range.
  for (const weight of [400, 500, 600, 700]) {
    withinBudget(`assets/mukta-latin-${weight}.woff2`, { raw: 24 * 1024, gzip: 24 * 1024, brotli: 24 * 1024 });
  }
  for (const weight of [400, 600]) {
    withinBudget(`assets/mukta-devanagari-${weight}.woff2`, { raw: 104 * 1024, gzip: 104 * 1024, brotli: 104 * 1024 });
  }
  withinBudget("assets/pigsfield-logo-ui.webp", { raw: 12 * 1024, gzip: 12 * 1024, brotli: 12 * 1024 });
  withinBudget("assets/pigbang-logo-nav.webp", { raw: 8 * 1024, gzip: 8 * 1024, brotli: 8 * 1024 });
  withinBudget("assets/pigbang-logo-display.webp", { raw: 14 * 1024, gzip: 14 * 1024, brotli: 14 * 1024 });
  withinBudget("assets/pigsfield-icon-192.png", { raw: 30 * 1024, gzip: 30 * 1024, brotli: 30 * 1024 });
  assert.equal(fs.existsSync(path.join(ROOT, "assets/pigbang-logo-ui.webp")), false, "the oversized PigBang UI mark must not return");

  const shell = ["index.html", "css/site.css", "js/site.js", "assets/pigsfield-logo-ui.webp"].map(read);
  const raw = shell.reduce((sum, item) => sum + item.length, 0);
  const gzipped = shell.reduce((sum, item) => sum + gzipSize(item), 0);
  const compressed = shell.reduce((sum, item) => sum + brotliSize(item), 0);
  // Removing the hub catalogue took the shell down to 193 KiB raw; the OTT surface, the
  // sidebar and the pillar table put 12 back. That is the ceiling: the next feature pays
  // for itself out of something else.
  assert.ok(raw <= 206 * 1024, `home render shell is ${kib(raw)} raw; budget is 206 KiB`);
  assert.ok(gzipped <= 53 * 1024, `home render shell is ${kib(gzipped)} gzip; budget is 53 KiB`);
  assert.ok(compressed <= 50 * 1024, `home render shell is ${kib(compressed)} Brotli; budget is 50 KiB`);
});

test("each route keeps its directly referenced payload within a mobile-safe ceiling", () => {
  // Re-baselined after the hub catalogues were replaced by links to the pages that already
  // held the same resources. These numbers are ~2% above what each route actually ships, so
  // an accidental regression fails but a deliberate change does not need the table rewritten
  // every time. The four hubs are the point of the exercise: /learn/ went from 418 KiB raw
  // and 167 KiB Brotli to 285 and 138, /rights/ from 438 and 171 to 285 and 138 — a whole
  // catalogue's data, its runtime and the YouTube player, none of which a hub needs to list
  // seven links. Every other route improved too, from the stylesheet alone.
  const routes = [
    ["index.html", 314, 148],
    ["learn/index.html", 301, 144],
    ["skills/index.html", 299, 143],
    ["tools/index.html", 301, 144],
    ["rights/index.html", 301, 144],
    // The exam panels are written into the page as markup now (tools/build-exams.mjs), so
    // crawlers can read the UPSC, RAS, SSC and NCERT material, and the 60 KiB data script is
    // gone. Raw bytes rose with the repeated link markup; Brotli, what actually crosses the
    // network, barely moved.
    // UPSC, RAS, the NCERT roadmap and the SSC subjects moved to their own pages, so the hub
    // dropped from 595 KiB to the short panels plus a card for each guide.
    ["exams/index.html", 347, 153],
    ["exams/upsc/index.html", 402, 157],
    ["exams/ras/index.html", 413, 157],
    ["exams/ncert-books-for-upsc-ras-ssc/index.html", 325, 152],
    ["exams/ssc/index.html", 405, 155],
    // Raised from 550 when the compact phone layout added ~9 KiB of phone-only rules, and
    // to 566 for the Liquid Glass layer and the phone tab bar.
    // +6 KiB raw for the prerendered header and footer (tools/build-chrome.mjs).
    ["watch/index.html", 572, 207],
    // PigBang now contains 1,697 films (up from the smaller legacy catalog).
    // Their full crawlable descriptions stay in HTML; only visible artwork is eager.
    // +2 KiB compressed allows the class-dependent selector and 12-title spotlight controls.
    // Other section budgets remain below their old ceilings.
    ["watch/channels/index.html", 484, 161],
    ["watch/apps/index.html", 635, 172],
    ["watch/films/index.html", 1150, 312],
    ["about/index.html", 303, 145],
    ["editorial/index.html", 300, 144],
    ["accessibility/index.html", 300, 144],
    ["privacy/index.html", 305, 146],
    ["submit/index.html", 300, 144],
    // The studio's markup is now in the served HTML (tools/build-ai.mjs), so its tool logos
    // count as direct references here. The browser fetched the same ~109 KiB of logos before,
    // once js/ai-studio.js had drawn them; the HTML itself grew by 24 KiB raw, 2 KiB Brotli.
    ["ai/index.html", 407, 200],
    // The generated topic pages carry the resources themselves, and still land well under
    // what the hub used to cost to list them.
    ["learn/nursery-to-class-5/index.html", 350, 148],
    ["learn/teacher-training/index.html", 352, 148],
    ["rights/information-and-records/index.html", 317, 147],
    // The Hindi pair carries the same resources with Hindi framing (tools/build-topics.mjs).
    ["hi/rights/information-and-records/index.html", 320, 148],
    // NCERT Library: ships the compact book catalog (~51 KiB Brotli) and loads PDF.js only when a chapter opens.
    // Raw 675 -> 695 KiB and Brotli 166 -> 171 KiB for progressive byte-range chapter streaming, short-read recovery,
    // and touch book-flip swipe gestures.
    // Raised to 780 raw and 190 Brotli (about 2% headroom, like the rest) for the Rajasthan
    // shelf: js/data/rajasthan.js lists 102 RSCERT and RBSE books with every lesson's file,
    // since DIKSHA follows no naming rule (+69 KiB raw, +15 KiB Brotli).
    ["ncert/index.html", 780, 190]
  ];

  for (const [htmlFile, rawBudgetKiB, brotliBudgetKiB] of routes) {
    const files = [...new Set([
      path.join(ROOT, htmlFile),
      ...localDependencies(htmlFile),
      path.join(ROOT, "assets/pigsfield-logo-ui.webp"),
      path.join(ROOT, "assets/pigbang-logo-nav.webp")
    ])];
    const raw = files.reduce((sum, file) => sum + readAbsolute(file).length, 0);
    const compressed = files.reduce((sum, file) => sum + brotliSize(readAbsolute(file)), 0);
    assert.ok(raw <= rawBudgetKiB * 1024, `${htmlFile} direct payload is ${kib(raw)} raw; budget is ${rawBudgetKiB} KiB`);
    assert.ok(compressed <= brotliBudgetKiB * 1024, `${htmlFile} direct payload is ${kib(compressed)} Brotli; budget is ${brotliBudgetKiB} KiB`);
  }
});

test("large optional features remain lazy and the service worker installs a small shell", () => {
  const home = text("index.html");
  assert.doesNotMatch(home, /js\/(?:data\/|catalog|watch|player|ai-studio|ai-worker)/i, "home must not eagerly load catalogs, media or AI");
  for (const page of ["about", "editorial", "accessibility", "privacy", "submit"]) {
    const html = text(`${page}/index.html`);
    assert.doesNotMatch(html, /js\/(?:data\/|catalog|watch|player|ai-studio|ai-worker)/i, `${page} must not eagerly load optional feature bundles`);
  }
  for (const htmlFile of ["index.html", ...["learn", "skills", "tools", "rights", "exams", "watch", "ncert", "about", "editorial", "accessibility", "privacy", "submit", "ai"].map((route) => `${route}/index.html`)]) {
    const html = text(htmlFile);
    for (const match of html.matchAll(/<script\b([^>]*)\bsrc=(?:"[^"]+"|'[^']+')[^>]*>/gi)) {
      assert.match(match[1] + match[0], /\bdefer\b|\basync\b|type=(?:"module"|'module')/i, `${htmlFile} has a parser-blocking local script`);
    }
  }
  assert.doesNotMatch(text("ncert/index.html"), /pdfjs|pdf\.min/i, "the NCERT Library must load PDF.js only when a chapter opens");

  const worker = text("sw.js");
  const entries = [...(worker.match(/const\s+CORE\s*=\s*\[([\s\S]*?)\];/)?.[1] || "").matchAll(/["']([^"']+)["']/g)].map((match) => match[1]);
  assert.ok(entries.length <= 7, `service-worker install shell has ${entries.length} entries; budget is 7`);
  const installFiles = entries.map((entry) => entry === "./" ? "index.html" : entry.replace(/^\.\//, ""));
  const installRaw = installFiles.reduce((sum, file) => sum + read(file).length, 0);
  assert.ok(installRaw <= 235 * 1024, `service-worker install shell is ${kib(installRaw)} raw; budget is 235 KiB`);
  assert.doesNotMatch(worker.match(/const\s+CORE\s*=\s*\[([\s\S]*?)\];/)?.[1] || "", /(?:data\/|ai-|catalog|watch|player|pigbang|ncert)/i);
  assert.match(worker, /navigationPreload\.enable\(\)[\s\S]*event\.preloadResponse/, "repeat navigations should use navigation preload");
});

test("a phone reaches the useful part of a page without scrolling past a poster", () => {
  const css = text("css/site.css");
  // Measured on a 375x812 phone before these rules existed: the catalogue hero ran 467px,
  // the search field sat at 958px and the first resource at 1202px — a screen and a half of
  // scrolling to reach anything. The homepage was worse: the six destinations began at 999px,
  // below a visitor counter, a headline, a paragraph and a 304px video card. The generic
  // hero had no mobile treatment at all, so phones rendered desktop-scale padding and type.
  const mobile = css.slice(css.indexOf("Above-the-fold pass"));
  assert.ok(mobile, "the phone above-the-fold block must exist");
  assert.match(mobile, /@media \(max-width: 52rem\)/, "these rules must not touch desktop");
  assert.match(mobile, /\.page-hero \{ padding: 2rem 0 1\.4rem; \}/, "the catalogue hero must stay compact on phones");
  assert.match(mobile, /\.home-hero \{ padding: 1\.5rem 0 1\.2rem; \}/, "the homepage hero must stay compact on phones");
  // The guide is one pill-shaped line under the hero actions on every width. The 19rem
  // .hero-guide-card poster it replaced is gone, along with the mobile rules that used to
  // fold it down; neither may come back and push the six paths below the fold again.
  assert.match(css, /\.hero-guide \{\s*display: inline-flex;/, "the guide must stay a compact inline row");
  assert.doesNotMatch(css, /hero-guide-card|guide-visual|guide-orbit|home-guide-mark|guide-copy/, "the replaced guide poster must stay deleted");
});

test("runtime work is deferred and long collections skip offscreen rendering", () => {
  const site = text("js/site.js");
  const css = text("css/site.css");
  assert.match(site, /requestIdleCallback\(register,\s*\{\s*timeout:\s*4000\s*\}\)/, "service-worker installation must wait for idle time");
  assert.doesNotMatch(site, /data-lang-toggle|startTranslationObserver|Translator\.create/, "browsers handle page translation natively; removed translation engine must not return");
  const summaryPinning = site.match(/function\s+pinActivatedSummary\([^)]*\)\s*\{([\s\S]*?)\n  \}\n\n  function setDetailsOpen/)?.[1] || "";
  assert.match(summaryPinning, /setTimeout\(/, "accordion position correction should run once after motion settles");
  assert.doesNotMatch(summaryPinning, /requestAnimationFrame|remainingFrames|maintainPosition/, "accordion pinning must not force layout on every animation frame");
  assert.match(css, /\.resource-card\s*\{[^}]*content-visibility:\s*auto/s);
  assert.match(css, /\.exam-subject\s*\{[^}]*content-visibility:\s*auto/s);
  assert.match(css, /\.syllabus-item\s*\{[^}]*content-visibility:\s*auto/s);
  assert.match(css, /@media\s*\(max-width:\s*52rem\)[\s\S]*?\.site-header[\s\S]*?backdrop-filter:\s*none/, "mobile sticky surfaces must avoid expensive live blur");
  assert.match(css, /\[data-site-header\]\s*\{[^}]*min-height:\s*var\(--header-h\)/, "the header mount must reserve its height before JavaScript draws it, or every page shifts");
});
