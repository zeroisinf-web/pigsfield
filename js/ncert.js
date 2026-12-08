/* Pigsfield NCERT Library.
 *
 * Browses js/data/ncert.js (every NCERT textbook plus twelve collections of other NCERT
 * publications) and reads chapters in place. NCERT does not allow its PDFs to be fetched
 * or framed from another site, so the reader asks the same-origin /api/ncert route
 * (worker/ncert.mjs) for the file and draws it with PDF.js, loaded only when a reader opens.
 * Covers come through the same route, with NCERT's own URL as the fallback.
 *
 * State lives in the address bar (?class=6&lang=hi&book=fesc1&ch=03), so every view and
 * every chapter can be shared, and the phone's back button closes the reader first. */
(() => {
  "use strict";

  const DATA = window.PF_NCERT;
  const app = document.querySelector("[data-ncert-app]");
  if (!DATA || !app) return;

  const NCERT = "https://ncert.nic.in/";
  const BASE = document.documentElement.dataset.base || "../";
  const PDFJS_DIR = "js/vendor/pdfjs-6.5.438/";
  const STORE_KEY = "pf-ncert";
  const PAGE_SIZE = 96;

  // Native names help a reader find their language at a glance; the code keeps URLs short.
  const LANGUAGES = {
    Hindi: ["hi", "हिन्दी"], English: ["en", "English"], Urdu: ["ur", "اردو"], Sanskrit: ["sa", "संस्कृत"],
    Marathi: ["mr", "मराठी"], Gujarati: ["gu", "ગુજરાતી"], Bengali: ["bn", "বাংলা"], Punjabi: ["pa", "ਪੰਜਾਬੀ"],
    Odia: ["or", "ଓଡ଼ିଆ"], Tamil: ["ta", "தமிழ்"], Telugu: ["te", "తెలుగు"], Kannada: ["kn", "ಕನ್ನಡ"],
    Malayalam: ["ml", "മലയാളം"], Assamese: ["as", "অসমীয়া"], Maithili: ["mai", "मैथिली"], Bodo: ["brx", "बड़ो"],
    Konkani: ["kok", "कोंकणी"], Sindhi: ["sd", "سنڌي"], Santhali: ["sat", ""], Manipuri: ["mni", ""],
    Nepali: ["ne", "नेपाली"], Dogri: ["doi", "डोगरी"], Kashmiri: ["ks", "کٲشُر"]
  };
  const LANG_BY_CODE = Object.fromEntries(Object.entries(LANGUAGES).map(([name, [code]]) => [code, name]));

  // Words people type for a subject, in English, Hinglish and Hindi.
  const SUBJECT_WORDS = {
    Mathematics: "maths math ganit ganita गणित",
    Science: "science vigyan विज्ञान",
    "Social Science": "sst social samajik सामाजिक history geography civics",
    "The World Around Us": "evs environmental paryavaran पर्यावरण",
    Hindi: "hindi हिंदी हिन्दी",
    English: "english angrezi अंग्रेज़ी अंग्रेजी",
    Sanskrit: "sanskrit संस्कृत",
    Physics: "physics bhautiki भौतिकी", Chemistry: "chemistry rasayan रसायन", Biology: "biology jeev जीव",
    History: "history itihas इतिहास", Geography: "geography bhugol भूगोल", Economics: "economics arthashastra अर्थशास्त्र",
    "Political Science": "polity civics rajniti राजनीति", Accountancy: "accounts lekhashastra", Psychology: "psychology manovigyan मनोविज्ञान",
    Sociology: "sociology samajshastra समाजशास्त्र", Arts: "art kala कला", "Physical Education and Well Being": "pe sports khel खेल yoga"
  };
  const SUBJECT_ORDER = ["Hindi", "English", "Mathematics", "Science", "The World Around Us", "Social Science", "Sanskrit", "Urdu",
    "Physics", "Chemistry", "Biology", "History", "Geography", "Political Science", "Economics", "Accountancy", "Business Studies"];

  const SHELF_NAMES = { textbooks: "Textbooks", vocational: "Vocational", r3: "Third language" };
  const PAGE_PHP = { textbooks: "textbook.php", vocational: "vocational.php", r3: "R3_learning_Resources.php" };
  const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12 };

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const pad = (n) => String(n).padStart(2, "0");
  const fold = (value) => String(value || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const icon = (path, extra = "") => `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"${extra}>${path}</svg>`;
  const ICON = {
    read: '<path d="M12 6.6C10.2 5.3 7.7 4.6 3.8 4.6v13.2c3.9 0 6.4.7 8.2 2 1.8-1.3 4.3-2 8.2-2V4.6c-3.9 0-6.4.7-8.2 2ZM12 6.6v13.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    scroll: '<rect x="6" y="3.5" width="12" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="6" y="13.5" width="12" height="7" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    download: '<path d="M12 4.5v10M7.5 10.5 12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    external: '<path d="M14 5h5v5M19 5l-8 8M17 14v4.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1h4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    arrow: '<path d="M5 12h13M13 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    back: '<path d="M14.5 6 8.5 12l6 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.7"/>'
  };

  /* ---------- Catalogue ---------- */

  const books = [];
  const bookByCode = new Map();
  for (const shelf of ["textbooks", "vocational", "r3"]) {
    for (const record of DATA.shelves[shelf] || []) {
      const [code, cls, subjectIndex, languageIndex, title, chapters, extras, vocationalBase] = record;
      const base = vocationalBase ? "vocational/pdf/" : "textbook/pdf/";
      const book = {
        shelf, code, cls, title, base,
        subject: DATA.subjects[subjectIndex],
        language: DATA.languages[languageIndex],
        chapterCount: typeof chapters === "number" ? chapters : chapters.length,
        rawChapters: chapters,
        rawExtras: extras || []
      };
      book.key = `${shelf}:${code}`;
      books.push(book);
      if (!bookByCode.has(code)) bookByCode.set(code, book);
    }
  }

  /** The reading order: Prelims, the chapters, then answers, glossary and the rest. */
  function contents(book) {
    if (book.contents) return book.contents;
    const list = [];
    const extras = book.rawExtras.map((extra) => (typeof extra === "string"
      ? { code: extra, label: DATA.extras[extra] || extra, path: `${book.base}${book.code}${extra}.pdf`, extra: true }
      : { code: `x${slugish(extra[0])}`, label: extra[0], path: extra[1].startsWith("http") ? "" : extra[1], href: extra[1].startsWith("http") ? extra[1] : NCERT + extra[1], extra: true }));
    const prelims = extras.find((extra) => extra.code === "ps");
    if (prelims) list.push(prelims);
    const chapters = typeof book.rawChapters === "number"
      ? Array.from({ length: book.rawChapters }, (_, i) => ({ code: pad(i + 1), label: `Chapter ${i + 1}`, n: i + 1 }))
      : book.rawChapters.map(([label, code]) => ({ code, label }));
    chapters.forEach((chapter) => list.push({ ...chapter, path: `${book.base}${book.code}${chapter.code}.pdf` }));
    extras.filter((extra) => extra.code !== "ps").forEach((extra) => list.push(extra));
    book.contents = list;
    return list;
  }

  function slugish(value) {
    return fold(value).replace(/[^a-z0-9]+/g, "").slice(0, 12);
  }

  const classLabel = (cls) => (cls >= 1 && cls <= 12 ? `Class ${cls}` : cls === 13 ? "Class 11–12" : "Special");
  const coverPath = (book) => `${book.base}${book.code}cc.jpg`;
  const zipUrl = (book) => `${NCERT}${book.base}${book.code}dd.zip`;
  const ncertPage = (book) => `${NCERT}${PAGE_PHP[book.shelf]}?${book.code}=0-${book.chapterCount}`;
  const apiUrl = (path) => `/api/ncert?p=${encodeURIComponent(path)}`;
  const fullUrl = (pathOrUrl) => (/^https?:/i.test(pathOrUrl) ? pathOrUrl : NCERT + pathOrUrl);
  const langName = (name) => {
    const [, native] = LANGUAGES[name] || [];
    return native && native !== name ? `${native} · ${name}` : name;
  };

  function subjectRank(subject) {
    const at = SUBJECT_ORDER.indexOf(subject);
    return at < 0 ? SUBJECT_ORDER.length : at;
  }

  function hue(text) {
    let h = 0;
    for (const ch of String(text)) h = (h * 31 + ch.codePointAt(0)) % 360;
    return h;
  }

  function haystack(book) {
    if (!book.hay) {
      const [, native] = LANGUAGES[book.language] || [];
      book.hay = fold(`${book.title} ${book.subject} ${SUBJECT_WORDS[book.subject] || ""} ${book.language} ${native || ""} ${book.code} ${SHELF_NAMES[book.shelf]}`);
    }
    return book.hay;
  }

  const collections = DATA.collections.map((collection) => ({
    ...collection,
    entries: collection.items.map(([group, title, path, format, cover]) => ({
      group: collection.groups[group], title, path, format, cover, collection
    }))
  }));
  const collectionById = new Map(collections.map((collection) => [collection.id, collection]));
  const entryByPath = new Map();
  collections.forEach((collection) => collection.entries.forEach((entry) => { if (!entryByPath.has(entry.path)) entryByPath.set(entry.path, entry); }));

  /* ---------- Saved progress ---------- */

  function loadStore() {
    try {
      const value = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      return { recent: Array.isArray(value.recent) ? value.recent : [], read: value.read && typeof value.read === "object" ? value.read : {}, prefs: value.prefs || {} };
    } catch (_) {
      return { recent: [], read: {}, prefs: {} };
    }
  }
  const store = loadStore();
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (_) {}
  }
  function remember(book, chapterCode, page) {
    store.recent = store.recent.filter((item) => item.code !== book.code);
    store.recent.unshift({ code: book.code, ch: chapterCode, p: page, t: Date.now() });
    store.recent.length = Math.min(store.recent.length, 12);
    const read = new Set(store.read[book.code] || []);
    read.add(chapterCode);
    store.read[book.code] = [...read].slice(-80);
    saveStore();
  }
  const progressFor = (book) => store.recent.find((item) => item.code === book.code);

  /* ---------- State and the address bar ---------- */

  const state = { where: "", lang: store.prefs.lang || "hi-en", subject: "", section: "", q: "", limit: PAGE_SIZE };

  function readUrl() {
    const params = new URLSearchParams(location.search);
    const cls = params.get("class");
    const shelf = params.get("shelf");
    const collection = params.get("collection");
    if (collection && collectionById.has(collection)) state.where = `c:${collection}`;
    else if (shelf === "vocational" || shelf === "r3") state.where = shelf;
    else if (cls && /^(all|\d{1,2}(-\d{1,2})?)$/.test(cls)) state.where = cls;
    else state.where = "";
    const lang = params.get("lang");
    if (lang && (lang === "hi-en" || lang === "all" || LANG_BY_CODE[lang])) state.lang = lang;
    state.subject = params.get("subject") || "";
    state.section = params.get("section") || "";
    state.q = params.get("q") || "";
    return { book: params.get("book"), ch: params.get("ch"), doc: params.get("doc") };
  }

  function urlFor(extra = {}) {
    const params = new URLSearchParams();
    const where = state.where;
    if (where.startsWith("c:")) params.set("collection", where.slice(2));
    else if (where === "vocational" || where === "r3") params.set("shelf", where);
    else if (where) params.set("class", where);
    if (where && !where.startsWith("c:") && state.lang !== "hi-en") params.set("lang", state.lang);
    if (state.subject && where && !where.startsWith("c:")) params.set("subject", state.subject);
    if (state.section && where.startsWith("c:")) params.set("section", state.section);
    if (state.q) params.set("q", state.q);
    for (const [key, value] of Object.entries(extra)) if (value) params.set(key, value);
    const query = params.toString();
    return `${location.pathname}${query ? `?${query}` : ""}`;
  }

  function syncUrl() {
    const params = new URLSearchParams(location.search);
    history.replaceState(history.state, "", urlFor({ book: params.get("book"), ch: params.get("ch"), doc: params.get("doc") }));
  }

  /* ---------- Browsing ---------- */

  const home = $("[data-nl-home]", app);
  const browse = $("[data-nl-browse]", app);
  const searchForm = $("[data-nl-search]", app);
  const searchInput = $("[data-nl-q]", app);
  const clearButton = $("[data-nl-clear]", app);

  function classRange(where) {
    if (where === "all") return null;
    const [from, to] = where.split("-").map(Number);
    const list = [];
    for (let n = from; n <= (to || from); n++) list.push(n);
    // Class 11 and 12 share NCERT's "XI & XII combined" books.
    if (list.includes(11) || list.includes(12)) list.push(13);
    return list;
  }

  function matchesLanguage(book, lang = state.lang) {
    if (lang === "all") return true;
    if (lang === "hi-en") return book.language === "Hindi" || book.language === "English";
    return book.language === LANG_BY_CODE[lang];
  }

  function shelfBooks(where = state.where) {
    if (where === "vocational" || where === "r3") return books.filter((book) => book.shelf === where);
    const range = classRange(where);
    return books.filter((book) => book.shelf === "textbooks" && (!range || range.includes(book.cls)));
  }

  function sortBooks(list) {
    return list.slice().sort((a, b) => (a.cls - b.cls) || (subjectRank(a.subject) - subjectRank(b.subject)) || a.subject.localeCompare(b.subject) || (a.language === b.language ? 0 : a.language === "Hindi" ? -1 : b.language === "Hindi" ? 1 : a.language.localeCompare(b.language)) || a.title.localeCompare(b.title));
  }

  function whereLabel(where = state.where) {
    if (!where) return "Library";
    if (where.startsWith("c:")) return collectionById.get(where.slice(2))?.name || "Collection";
    if (where === "all") return "All classes";
    if (where === "vocational") return "Vocational";
    if (where === "r3") return "Third language";
    const [from, to] = where.split("-");
    return to ? `Class ${from} to ${to}` : `Class ${from}`;
  }

  function whereOptions() {
    const option = (value, label) => `<option value="${esc(value)}"${state.where === value ? " selected" : ""}>${esc(label)}</option>`;
    const classes = Array.from({ length: 12 }, (_, i) => option(String(i + 1), `Class ${i + 1}`)).join("");
    const range = /^\d+-\d+$/.test(state.where) ? option(state.where, whereLabel()) : "";
    return `<optgroup label="Textbooks">${option("all", "All classes")}${range}${classes}</optgroup>`
      + `<optgroup label="Shelves">${option("vocational", "Vocational")}${option("r3", "Third language")}</optgroup>`
      + `<optgroup label="More from NCERT">${collections.map((collection) => option(`c:${collection.id}`, collection.name)).join("")}</optgroup>`;
  }

  function languageOptions(pool) {
    const present = new Set(pool.map((book) => book.language));
    const option = (value, label, count) => `<option value="${esc(value)}"${state.lang === value ? " selected" : ""}${count ? "" : " disabled"}>${esc(label)}</option>`;
    const count = (lang) => pool.filter((book) => matchesLanguage(book, lang)).length;
    const main = ["Hindi", "English", "Urdu", "Sanskrit"].filter((name) => present.has(name));
    const rest = [...present].filter((name) => !main.includes(name)).sort((a, b) => a.localeCompare(b));
    return option("hi-en", "Hindi + English", count("hi-en"))
      + main.map((name) => option(LANGUAGES[name][0], langName(name), 1)).join("")
      + (rest.length ? `<optgroup label="More languages">${rest.map((name) => option(LANGUAGES[name]?.[0] || name, langName(name), 1)).join("")}</optgroup>` : "")
      + option("all", "All languages", pool.length);
  }

  function pickHtml(name, label, options) {
    return `<label class="nl-pick"><span class="sr-only">${esc(label)}</span><select data-nl-pick="${name}">${options}</select></label>`;
  }

  function render() {
    const searching = Boolean(state.q.trim());
    searchInput.value = state.q;
    clearButton.hidden = !state.q;
    home.hidden = Boolean(state.where) || searching;
    browse.hidden = !home.hidden;
    if (home.hidden === false) {
      renderRecent();
      return;
    }
    if (searching) renderSearch();
    else if (state.where.startsWith("c:")) renderCollection();
    else renderShelf();
  }

  function toolbar(extraPicks) {
    return `<div class="nl-toolbar"><a class="nl-back" href="${esc(location.pathname)}" data-nl-home-link aria-label="Library home">${icon(ICON.grid)}<span>Library</span></a>${pickHtml("where", "Shelf", whereOptions())}${extraPicks}</div>`;
  }

  function renderShelf() {
    const pool = shelfBooks();
    if (state.lang !== "all" && state.lang !== "hi-en" && !pool.some((book) => matchesLanguage(book))) state.lang = "hi-en";
    let inLanguage = pool.filter((book) => matchesLanguage(book));
    if (!inLanguage.length && pool.length) {
      // Vocational and third-language shelves have no Hindi + English pair for every book.
      inLanguage = pool;
    }
    const subjects = [...new Set(inLanguage.map((book) => book.subject))].sort((a, b) => subjectRank(a) - subjectRank(b) || a.localeCompare(b));
    if (state.subject && !subjects.includes(state.subject)) state.subject = "";
    const list = sortBooks(inLanguage.filter((book) => !state.subject || book.subject === state.subject));

    const subjectPick = pickHtml("subject", "Subject", `<option value="">All subjects</option>${subjects.map((subject) => `<option value="${esc(subject)}"${state.subject === subject ? " selected" : ""}>${esc(subject)}</option>`).join("")}`);
    let html = toolbar(pickHtml("lang", "Language", languageOptions(pool)) + subjectPick);

    if (!list.length) {
      html += `<div class="nl-empty"><strong>No books here yet</strong><p>Try another language or subject.</p></div>`;
      browse.innerHTML = html;
      return;
    }
    const shown = list.slice(0, state.limit);
    const multiClass = new Set(shown.map((book) => book.cls)).size > 1;
    if (multiClass) {
      const groups = new Map();
      shown.forEach((book) => {
        const label = state.where === "vocational" || state.where === "r3" ? classLabel(book.cls) : classLabel(book.cls);
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label).push(book);
      });
      for (const [label, group] of groups) html += `<section class="nl-group"><h2 class="nl-h2">${esc(label)}</h2><div class="nl-grid">${group.map((book) => bookCard(book)).join("")}</div></section>`;
    } else {
      html += `<div class="nl-grid">${shown.map((book) => bookCard(book)).join("")}</div>`;
    }
    if (list.length > shown.length) html += `<div class="nl-more"><button class="button ghost" type="button" data-nl-more>Show more books</button></div>`;
    browse.innerHTML = html;
  }

  function bookCard(book, { showClass = false } = {}) {
    const progress = progressFor(book);
    const chapter = progress && contents(book).find((item) => item.code === progress.ch);
    const meta = [showClass || state.where === "all" || state.q ? classLabel(book.cls) : "", book.subject, book.language === book.subject ? "" : book.language].filter(Boolean).join(" · ");
    return `<a class="nl-book" href="${esc(urlFor({ book: book.code }))}" data-nl-book="${esc(book.code)}">`
      + `<span class="nl-cover" style="--nl-hue:${hue(book.subject)}"><span class="nl-cover-fallback" aria-hidden="true"><b>${esc(book.title)}</b><small>${esc(classLabel(book.cls))}</small></span>`
      + `<img src="${esc(apiUrl(coverPath(book)))}" alt="" loading="lazy" decoding="async" width="240" height="320" referrerpolicy="no-referrer">`
      + `${chapter ? `<span class="nl-badge">${esc(chapter.n ? `Ch ${chapter.n}` : chapter.label)}</span>` : ""}</span>`
      + `<span class="nl-book-title">${esc(book.title)}</span><span class="nl-book-meta">${esc(meta)}</span></a>`;
  }

  function renderRecent() {
    const slot = $("[data-nl-recent]", home);
    const recent = store.recent.map((item) => ({ item, book: bookByCode.get(item.code) })).filter((entry) => entry.book).slice(0, 6);
    if (!recent.length) { slot.innerHTML = ""; return; }
    slot.innerHTML = `<section class="nl-block nl-recent"><h2 class="nl-h2">Continue reading</h2><div class="nl-recent-row">${recent.map(({ item, book }) => {
      const chapter = contents(book).find((entry) => entry.code === item.ch);
      return `<a class="nl-recent-card" href="${esc(urlFor({ book: book.code, ch: item.ch }))}" data-nl-resume="${esc(book.code)}" data-ch="${esc(item.ch)}">`
        + `<span class="nl-cover nl-cover-sm" style="--nl-hue:${hue(book.subject)}"><span class="nl-cover-fallback" aria-hidden="true"><b>${esc(book.title)}</b></span><img src="${esc(apiUrl(coverPath(book)))}" alt="" loading="lazy" decoding="async" width="120" height="160" referrerpolicy="no-referrer"></span>`
        + `<span><b>${esc(book.title)}</b><small>${esc(classLabel(book.cls))} · ${esc(chapter ? chapter.label : "")}${item.p > 1 ? `, page ${item.p}` : ""}</small></span></a>`;
    }).join("")}</div></section>`;
  }

  function formatTag(entry) {
    return `<span class="nl-tag nl-tag-${esc(entry.format.toLowerCase())}">${esc(entry.format === "Portal" ? "Website" : entry.format)}</span>`;
  }

  function entryRow(entry) {
    const url = fullUrl(entry.path);
    const readable = entry.format === "PDF" && !/^https?:/i.test(entry.path);
    const action = readable
      ? `<a class="nl-row-main" href="${esc(urlFor({ doc: entry.path }))}" data-nl-doc="${esc(entry.path)}">`
      : `<a class="nl-row-main" href="${esc(url)}" target="_blank" rel="noopener noreferrer">`;
    const trailing = readable
      ? `<a class="icon-button nl-row-dl" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Open the PDF on ncert.nic.in" title="Open original">${icon(ICON.external)}</a>`
      : `<span class="nl-row-go" aria-hidden="true">${icon(entry.format === "EPUB" || entry.format === "ZIP" ? ICON.download : ICON.external)}</span>`;
    return `<li class="nl-row">${action}<span class="nl-row-title">${esc(entry.title)}</span>${formatTag(entry)}</a>${trailing}</li>`;
  }

  function entryCard(entry) {
    const readable = entry.format === "PDF" && !/^https?:/i.test(entry.path);
    return `<a class="nl-book" href="${esc(readable ? urlFor({ doc: entry.path }) : fullUrl(entry.path))}"${readable ? ` data-nl-doc="${esc(entry.path)}"` : ' target="_blank" rel="noopener noreferrer"'}>`
      + `<span class="nl-cover" style="--nl-hue:${hue(entry.group)}"><span class="nl-cover-fallback" aria-hidden="true"><b>${esc(entry.title)}</b></span>`
      + `<img src="${esc(apiUrl(entry.cover))}" alt="" loading="lazy" decoding="async" width="240" height="320" referrerpolicy="no-referrer"></span>`
      + `<span class="nl-book-title">${esc(entry.title)}</span><span class="nl-book-meta">${esc(entry.group)}</span></a>`;
  }

  function renderCollection() {
    const collection = collectionById.get(state.where.slice(2));
    if (state.section && !collection.groups.includes(state.section)) state.section = "";
    const sectionPick = collection.groups.length > 1
      ? pickHtml("section", "Section", `<option value="">All sections</option>${collection.groups.map((group) => `<option value="${esc(group)}"${state.section === group ? " selected" : ""}>${esc(group)}</option>`).join("")}`)
      : "";
    let html = toolbar(sectionPick) + `<p class="nl-intro">${esc(collection.blurb)}. From <a href="${esc(collection.source)}" target="_blank" rel="noopener noreferrer">ncert.nic.in</a>.</p>`;
    const entries = collection.entries.filter((entry) => !state.section || entry.group === state.section);
    const groups = new Map();
    entries.forEach((entry) => {
      if (!groups.has(entry.group)) groups.set(entry.group, []);
      groups.get(entry.group).push(entry);
    });
    for (const [group, list] of groups) {
      const withCovers = list.filter((entry) => entry.cover);
      const rows = list.filter((entry) => !entry.cover);
      html += `<section class="nl-group"><h2 class="nl-h2">${esc(group)}</h2>`;
      if (withCovers.length) html += `<div class="nl-grid">${withCovers.map(entryCard).join("")}</div>`;
      if (rows.length) html += `<ul class="nl-rows">${rows.map(entryRow).join("")}</ul>`;
      html += `</section>`;
    }
    browse.innerHTML = html;
  }

  /** "class 10 science", "10th maths", "कक्षा 6 विज्ञान", "vi hindi" */
  function parseQuery(raw) {
    let text = fold(raw).replace(/[,.;:!?]/g, " ");
    let cls = 0;
    text = text.replace(/\b(?:class|cls|std|kaksha|grade)\s*(\d{1,2}|xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b|कक्षा\s*(\d{1,2})|\b(\d{1,2})(?:st|nd|rd|th)\b/g, (match, a, b, c) => {
      const value = a || b || c;
      const n = ROMAN[value] || Number(value);
      if (n >= 1 && n <= 12) cls = n;
      return " ";
    });
    const words = text.split(/\s+/).filter(Boolean);
    // A bare number that is a class ("science 9") counts as one.
    const remaining = [];
    for (const word of words) {
      if (!cls && /^\d{1,2}$/.test(word) && Number(word) >= 1 && Number(word) <= 12) cls = Number(word);
      else remaining.push(word);
    }
    return { cls, words: remaining };
  }

  function renderSearch() {
    const { cls, words } = parseQuery(state.q);
    const namesLanguage = words.some((word) => Object.entries(LANGUAGES).some(([name, [, native]]) => fold(name) === word || (native && fold(native) === word)));
    const bookHits = sortBooks(books.filter((book) => {
      if (cls && !(book.cls === cls || (book.cls === 13 && cls >= 11))) return false;
      if (!namesLanguage && !matchesLanguage(book)) return false;
      const hay = haystack(book);
      return words.every((word) => hay.includes(word));
    }));
    // A book listed on two shelves (a vocational book is also a textbook) appears once.
    const seen = new Set();
    const uniqueBooks = bookHits.filter((book) => (seen.has(book.code) ? false : seen.add(book.code)));
    const entryHits = words.length ? collections.flatMap((collection) => collection.entries.filter((entry) => {
      const hay = fold(`${entry.title} ${entry.group} ${collection.name}`);
      if (cls && !new RegExp(`\\bclass (${Object.keys(ROMAN).find((key) => ROMAN[key] === cls)}|${cls})\\b`).test(hay)) return false;
      return words.every((word) => hay.includes(word));
    })) : [];

    let html = `<div class="nl-toolbar"><a class="nl-back" href="${esc(location.pathname)}" data-nl-home-link aria-label="Library home">${icon(ICON.grid)}<span>Library</span></a>`
      + (namesLanguage ? "" : pickHtml("lang", "Language", languageOptions(books)))
      + `</div>`;
    if (!uniqueBooks.length && !entryHits.length) {
      html += `<div class="nl-empty"><strong>Nothing found for “${esc(state.q)}”</strong><p>Try a book name like <em>Curiosity</em>, a subject like <em>maths</em>, or a class like <em>class 8</em>.${state.lang === "all" || namesLanguage ? "" : ` Or <button class="link-button nl-inline" type="button" data-nl-all-langs>search every language</button>.`}</p></div>`;
      browse.innerHTML = html;
      return;
    }
    if (uniqueBooks.length) {
      html += `<section class="nl-group"><h2 class="nl-h2">Textbooks</h2><div class="nl-grid">${uniqueBooks.slice(0, state.limit).map((book) => bookCard(book, { showClass: true })).join("")}</div>`;
      if (uniqueBooks.length > state.limit) html += `<div class="nl-more"><button class="button ghost" type="button" data-nl-more>Show more books</button></div>`;
      html += `</section>`;
    }
    if (entryHits.length) {
      html += `<section class="nl-group"><h2 class="nl-h2">Other NCERT publications</h2><ul class="nl-rows">${entryHits.slice(0, 60).map((entry) => entryRow({ ...entry, title: `${entry.title} — ${entry.group}` })).join("")}</ul></section>`;
    }
    browse.innerHTML = html;
  }

  /* ---------- Events: browsing ---------- */

  function go(changes, { push = false } = {}) {
    Object.assign(state, changes, { limit: PAGE_SIZE });
    if ("lang" in changes) { store.prefs.lang = state.lang; saveStore(); }
    const url = urlFor();
    if (push) history.pushState({ nl: "view" }, "", url);
    else history.replaceState(history.state, "", url);
    render();
    if (push) app.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  app.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target;
    const homeLink = target.closest("[data-nl-home-link]");
    if (homeLink) {
      event.preventDefault();
      go({ where: "", subject: "", section: "", q: "" }, { push: true });
      return;
    }
    const tile = target.closest(".nl-class, .nl-shelf, .nl-collection");
    if (tile) {
      event.preventDefault();
      const params = new URL(tile.href).searchParams;
      const collection = params.get("collection");
      go({ where: collection ? `c:${collection}` : params.get("shelf") || params.get("class"), subject: "", section: "", q: "" }, { push: true });
      return;
    }
    const resume = target.closest("[data-nl-resume]");
    if (resume) {
      event.preventDefault();
      const book = bookByCode.get(resume.dataset.nlResume);
      if (book) openReader({ book, chapterCode: resume.dataset.ch, push: true, resume: true });
      return;
    }
    const card = target.closest("[data-nl-book]");
    if (card) {
      event.preventDefault();
      const book = bookByCode.get(card.dataset.nlBook);
      if (book) openSheet(book, { push: true });
      return;
    }
    const doc = target.closest("[data-nl-doc]");
    if (doc) {
      event.preventDefault();
      const entry = entryByPath.get(doc.dataset.nlDoc);
      if (entry) openReader({ entry, push: true });
      return;
    }
    if (target.closest("[data-nl-more]")) {
      state.limit += PAGE_SIZE;
      render();
      return;
    }
    if (target.closest("[data-nl-all-langs]")) go({ lang: "all" });
  });

  app.addEventListener("change", (event) => {
    const pick = event.target.closest("[data-nl-pick]");
    if (!pick) return;
    const name = pick.dataset.nlPick;
    if (name === "where") go({ where: pick.value, subject: "", section: "" });
    else if (name === "lang") go({ lang: pick.value });
    else if (name === "subject") go({ subject: pick.value });
    else if (name === "section") go({ section: pick.value });
  });

  let searchTimer = 0;
  searchInput.addEventListener("input", () => {
    clearButton.hidden = !searchInput.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => go({ q: searchInput.value.trim() }), 160);
  });
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearTimeout(searchTimer);
    go({ q: searchInput.value.trim() });
    searchInput.blur();
  });
  clearButton.addEventListener("click", () => {
    searchInput.value = "";
    go({ q: "" });
    searchInput.focus();
  });

  // A cover that the proxy cannot fetch is tried at NCERT directly, then left to the
  // typographic fallback drawn underneath it.
  // A cover NCERT does not have leaves the tinted title tile behind it in view. Covers come
  // only through /api/ncert, so the visitor's browser contacts nobody else to paint a card.
  const hideBrokenCover = (event) => {
    if (event.target instanceof HTMLImageElement) event.target.hidden = true;
  };
  app.addEventListener("error", hideBrokenCover, true);

  /* ---------- Book sheet ---------- */

  const sheet = $("[data-nl-sheet]");
  const sheetTitle = $("[data-nl-sheet-title]");
  const sheetBody = $("[data-nl-sheet-body]");
  let sheetBook = null;
  sheet.addEventListener("error", hideBrokenCover, true);

  function openSheet(book, { push = false } = {}) {
    sheetBook = book;
    const list = contents(book);
    const read = new Set(store.read[book.code] || []);
    const progress = progressFor(book);
    const resume = progress && list.find((item) => item.code === progress.ch);
    const first = list.find((item) => item.n === 1) || list.find((item) => !item.extra) || list[0];
    const chapters = list.filter((item) => !item.extra);
    const numbered = chapters.every((item) => item.n);
    const extras = list.filter((item) => item.extra);

    sheetTitle.textContent = book.title;
    sheetBody.innerHTML = `<div class="nl-sheet-head">`
      + `<span class="nl-cover nl-cover-md" style="--nl-hue:${hue(book.subject)}"><span class="nl-cover-fallback" aria-hidden="true"><b>${esc(book.title)}</b></span><img src="${esc(apiUrl(coverPath(book)))}" alt="Cover of ${esc(book.title)}" decoding="async" width="240" height="320" referrerpolicy="no-referrer"></span>`
      + `<div class="nl-sheet-info"><p class="nl-sheet-meta">${esc([classLabel(book.cls), book.subject, langName(book.language)].join(" · "))}</p>`
      + `<div class="nl-sheet-actions">`
      + (resume ? `<button class="button" type="button" data-nl-open="${esc(resume.code)}" data-nl-resume-page>${icon(ICON.read)}Continue ${esc(resume.n ? `chapter ${resume.n}` : resume.label)}</button>`
        : first ? `<button class="button" type="button" data-nl-open="${esc(first.code)}">${icon(ICON.read)}Start reading</button>` : "")
      + `<a class="button ghost" href="${esc(zipUrl(book))}" rel="noopener noreferrer">${icon(ICON.download)}Whole book (ZIP)</a>`
      + `<a class="icon-button nl-sheet-ext" href="${esc(ncertPage(book))}" target="_blank" rel="noopener noreferrer" aria-label="Open this book on ncert.nic.in" title="ncert.nic.in">${icon(ICON.external)}</a>`
      + `</div></div></div>`
      + `<h3 class="nl-h3">Chapters</h3>`
      + (numbered
        ? `<div class="nl-chapters">${chapters.map((item) => `<button class="nl-chapter${read.has(item.code) ? " is-read" : ""}" type="button" data-nl-open="${esc(item.code)}" aria-label="${esc(item.label)}${read.has(item.code) ? ", opened before" : ""}">${item.n}</button>`).join("")}</div>`
        : `<ul class="nl-rows nl-chapter-rows">${chapters.map((item) => `<li class="nl-row"><button class="nl-row-main" type="button" data-nl-open="${esc(item.code)}"><span class="nl-row-title">${esc(item.label)}</span>${read.has(item.code) ? '<span class="nl-dot" aria-label="opened before"></span>' : ""}</button></li>`).join("")}</ul>`)
      + (extras.length ? `<h3 class="nl-h3">Also in this book</h3><div class="nl-extras">${extras.map((item) => item.path
        ? `<button class="filter-chip" type="button" data-nl-open="${esc(item.code)}">${esc(item.label)}</button>`
        : `<a class="filter-chip" href="${esc(item.href)}" target="_blank" rel="noopener noreferrer">${esc(item.label)}</a>`).join("")}</div>` : "");

    if (!sheet.open) sheet.showModal();
    sheetBody.scrollTop = 0;
    if (push) history.pushState({ nl: "book" }, "", urlFor({ book: book.code }));
  }

  function closeSheetUi() {
    sheetBook = null;
    if (sheet.open) sheet.close();
  }

  function closeSheet() {
    if (history.state && history.state.nl === "book") history.back();
    else {
      closeSheetUi();
      history.replaceState(null, "", urlFor());
    }
  }

  sheet.addEventListener("cancel", (event) => { event.preventDefault(); closeSheet(); });
  $("[data-nl-sheet-close]").addEventListener("click", closeSheet);
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) { closeSheet(); return; }
    const open = event.target.closest("[data-nl-open]");
    if (open && sheetBook) openReader({ book: sheetBook, chapterCode: open.dataset.nlOpen, push: true, resume: open.hasAttribute("data-nl-resume-page") });
  });

  /* ---------- Reader ---------- */

  const reader = $("[data-nl-reader]");
  const stage = $("[data-nl-stage]", reader);
  const scroller = $("[data-nl-scroll]", reader);
  const spread = $("[data-nl-spread]", reader);
  const stateBox = $("[data-nl-rstate]", reader);
  const rTitle = $("[data-nl-rtitle]", reader);
  const rSub = $("[data-nl-rsub]", reader);
  const rPage = $("[data-nl-rpage]", reader);
  const chapterSelect = $("[data-nl-chapter]", reader);
  const progressBar = $("[data-nl-progress]", reader);
  const original = $("[data-nl-original]", reader);
  const modeButton = $("[data-nl-mode]", reader);
  const flipButtons = [...reader.querySelectorAll("[data-nl-flip]")];

  const R = {
    book: null, entry: null, items: [], index: 0, doc: null, bytes: null, pages: 0, page: 1,
    mode: store.prefs.mode || (window.matchMedia("(min-width: 64rem)").matches ? "book" : "scroll"),
    zoom: 1, seq: 0, renderSeq: 0, turnSeq: 0, rendered: new Set(), observer: null, aspect: 1.414, download: null
  };
  const bytesCache = new Map();
  const renderTasks = new WeakMap();
  let pdfjs = null;

  function loadPdfjs() {
    if (!pdfjs) {
      const dir = new URL(BASE + PDFJS_DIR, location.href).href;
      pdfjs = import(`${dir}pdf.min.mjs`).then((lib) => {
        lib.GlobalWorkerOptions.workerSrc = `${dir}pdf.worker.min.mjs`;
        return { lib, wasmUrl: `${dir}wasm/` };
      });
      pdfjs.catch(() => { pdfjs = null; });
    }
    return pdfjs;
  }

  const wide = () => stage.clientWidth >= 880;
  const twoUp = () => R.mode === "book" && wide();

  function readerTitleFor() {
    if (R.book) return { title: R.book.title, sub: `${classLabel(R.book.cls)} · ${R.book.subject}` };
    return { title: R.entry.title, sub: `${R.entry.collection.name} · ${R.entry.group}` };
  }

  function openReader({ book = null, entry = null, chapterCode = "", push = false, resume = false }) {
    R.book = book;
    R.entry = entry;
    R.items = book ? contents(book).filter((item) => item.path) : [{ code: "doc", label: entry.title, path: entry.path }];
    let index = R.items.findIndex((item) => item.code === chapterCode);
    if (index < 0) index = Math.max(0, R.items.findIndex((item) => item.n === 1));
    const { title, sub } = readerTitleFor();
    rTitle.textContent = title;
    rSub.textContent = sub;
    chapterSelect.innerHTML = R.items.map((item, i) => `<option value="${i}">${esc(item.label)}</option>`).join("");
    chapterSelect.hidden = !book;
    rSub.hidden = Boolean(book);
    if (!reader.open) {
      reader.showModal();
      document.documentElement.classList.add("nl-reading");
    }
    updateModeButton();
    const progress = book && resume ? progressFor(book) : null;
    loadChapter(index, { push, page: progress && progress.ch === R.items[index].code ? progress.p : 1 });
  }

  function chapterUrlParams(item) {
    return R.book ? { book: R.book.code, ch: item.code } : { doc: R.entry.path };
  }

  async function loadChapter(index, { push = false, page = 1, fresh = false } = {}) {
    const item = R.items[index];
    if (!item) return;
    const seq = ++R.seq;
    R.index = index;
    chapterSelect.value = String(index);
    original.href = fullUrl(item.path);
    const url = urlFor(chapterUrlParams(item));
    if (push) history.pushState({ nl: "read" }, "", url);
    else history.replaceState(history.state, "", url);

    teardownDoc();
    showState(`<div class="nl-skeleton" aria-hidden="true"></div><p class="nl-loading">Opening ${esc(item.label)}… <span data-nl-pct></span></p>`);
    try {
      let bytes = fresh ? null : bytesCache.get(item.path);
      if (!bytes) {
        // Leaving the chapter or the reader stops its download, which matters on mobile data.
        R.download = new AbortController();
        bytes = await fetchPdf(item.path, (pct) => {
          if (seq !== R.seq) return;
          const slot = $("[data-nl-pct]", stateBox);
          if (slot) slot.textContent = `${pct}%`;
        }, { fresh, signal: R.download.signal });
      }
      if (seq !== R.seq) return;
      const { lib, wasmUrl } = await loadPdfjs();
      if (seq !== R.seq) return;
      const doc = await lib.getDocument({ data: bytes.slice(), wasmUrl, isOffscreenCanvasSupported: true, isEvalSupported: false, enableXfa: false }).promise;
      // Kept only once PDF.js has opened it, so a damaged copy is never reused.
      cacheBytes(item.path, bytes);
      if (seq !== R.seq) { doc.destroy(); return; }
      R.doc = doc;
      R.bytes = bytes;
      R.pages = doc.numPages;
      const first = await doc.getPage(1);
      const viewport = first.getViewport({ scale: 1 });
      R.aspect = viewport.height / viewport.width;
      R.page = Math.min(Math.max(1, page), R.pages);
      // Counted as read (and as "Continue reading") only once it has actually opened.
      if (R.book) remember(R.book, item.code, R.page);
      stateBox.hidden = true;
      layout();
      document.title = `${item.label} · ${readerTitleFor().title} | NCERT Library`;
    } catch (error) {
      bytesCache.delete(item.path);
      if (seq !== R.seq) return;
      const href = fullUrl(item.path);
      const why = error && error.status === 404
        ? "NCERT's site does not have this file at the moment."
        : "NCERT's server did not send it. It may be busy; try again, or open it on NCERT's site.";
      showState(`<div class="nl-error"><strong>This chapter would not open here</strong><p>${why}</p><div class="nl-error-actions"><button class="button" type="button" data-nl-retry>Try again</button><a class="button ghost" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${icon(ICON.external)}Open on ncert.nic.in</a></div></div>`);
    }
  }

  function cacheBytes(path, bytes) {
    bytesCache.set(path, bytes);
    while (bytesCache.size > 3) bytesCache.delete(bytesCache.keys().next().value);
  }

  // NCERT's server is slow and sometimes stops mid-file. A download that sends nothing for
  // STALL_MS is abandoned and tried once more before the reader shows "Try again".
  const STALL_MS = 30000;

  async function fetchPdf(path, onProgress, { fresh = false, signal = null } = {}) {
    try {
      return await fetchPdfOnce(path, onProgress, fresh, signal);
    } catch (error) {
      if ((signal && signal.aborted) || (error && error.status && error.status < 500)) throw error;
      return fetchPdfOnce(path, onProgress, true, signal);
    }
  }

  async function fetchPdfOnce(path, onProgress, fresh, signal) {
    const controller = new AbortController();
    if (signal) signal.addEventListener("abort", () => controller.abort(), { once: true });
    let timer = 0;
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => controller.abort(), STALL_MS); };
    arm();
    try {
      // "reload" skips the browser's copy, which matters after a broken download.
      const response = await fetch(apiUrl(path), { signal: controller.signal, cache: fresh ? "reload" : "default" });
      return await readPdf(response, onProgress, arm);
    } finally {
      clearTimeout(timer);
    }
  }

  async function readPdf(response, onProgress, arm) {
    if (!response.ok || !response.body) throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status });
    const total = Number(response.headers.get("Content-Length")) || 0;
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    for (;;) {
      arm();
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      if (total) onProgress(Math.min(99, Math.round((received / total) * 100)));
    }
    // NCERT sometimes closes the connection early; a short file is retried, not shown broken.
    if (total && received !== total) throw new Error(`Short read ${received}/${total}`);
    const bytes = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    // %PDF
    if (bytes[0] !== 0x25 || bytes[1] !== 0x50 || bytes[2] !== 0x44 || bytes[3] !== 0x46) throw Object.assign(new Error("Not a PDF"), { status: 415 });
    return bytes;
  }

  function teardownDoc() {
    if (R.download) { R.download.abort(); R.download = null; }
    R.renderSeq++;
    dropSpreads();
    if (R.observer) { R.observer.disconnect(); R.observer = null; }
    R.rendered.clear();
    scroller.innerHTML = "";
    spread.innerHTML = "";
    if (R.doc) { try { R.doc.destroy(); } catch (_) {} }
    R.doc = null;
    R.bytes = null;
    R.pages = 0;
    rPage.textContent = "";
    progressBar.style.width = "0";
    flipButtons.forEach((button) => { button.hidden = true; });
  }

  function showState(html) {
    stateBox.innerHTML = html;
    stateBox.hidden = false;
    scroller.hidden = true;
    spread.hidden = true;
  }

  function layout() {
    if (!R.doc) return;
    R.renderSeq++;
    dropSpreads();
    reader.dataset.mode = R.mode;
    reader.style.setProperty("--nl-zoom", String(R.zoom));
    if (R.mode === "scroll") buildScroll();
    else buildSpread();
  }

  /* Scroll view: every page in a column, painted only while it is near the screen. */
  function buildScroll() {
    spread.hidden = true;
    spread.innerHTML = "";
    scroller.hidden = false;
    flipButtons.forEach((button) => { button.hidden = true; });
    if (R.observer) R.observer.disconnect();
    R.rendered.clear();
    const frag = document.createDocumentFragment();
    for (let n = 1; n <= R.pages; n++) {
      const box = document.createElement("div");
      box.className = "nl-page";
      box.dataset.page = String(n);
      box.style.aspectRatio = `1 / ${R.aspect}`;
      box.innerHTML = `<canvas></canvas><span class="nl-page-num">${n}</span>`;
      frag.append(box);
    }
    frag.append(endCard());
    scroller.innerHTML = "";
    scroller.append(frag);
    const seq = R.renderSeq;
    R.observer = new IntersectionObserver((records) => {
      for (const record of records) {
        const box = record.target;
        const n = Number(box.dataset.page);
        if (record.isIntersecting) {
          if (!R.rendered.has(n)) { R.rendered.add(n); paint(box.querySelector("canvas"), n, box.clientWidth, seq); }
        } else if (R.rendered.has(n)) {
          R.rendered.delete(n);
          release(box.querySelector("canvas"));
        }
      }
    }, { root: stage, rootMargin: "120% 0px" });
    scroller.querySelectorAll(".nl-page").forEach((box) => R.observer.observe(box));
    const target = scroller.querySelector(`[data-page="${R.page}"]`);
    stage.scrollTop = target && R.page > 1 ? target.offsetTop - 12 : 0;
    updatePageLabel();
  }

  function endCard() {
    const next = R.items[R.index + 1];
    const card = document.createElement("div");
    card.className = "nl-end";
    card.innerHTML = next
      ? `<p>End of ${esc(R.items[R.index].label)}</p><button class="button" type="button" data-nl-next-chapter>Next: ${esc(next.label)}${icon(ICON.arrow)}</button>`
      : `<p>${R.book ? "End of the book" : "End of the document"}</p><button class="button ghost" type="button" data-nl-reader-done>Close the reader</button>`;
    return card;
  }

  /* Book view: one or two pages fitted to the screen, turned with arrows, taps or swipes. */
  function spreadPages(page = R.page) {
    if (!twoUp()) return [page];
    const left = page % 2 === 0 ? page - 1 : page;
    return [left, left + 1].filter((n) => n >= 1 && n <= R.pages);
  }

  // Spreads are painted ahead: the one on screen plus its neighbours, so a turn swaps in a
  // finished page instead of waiting ~2 s for PDF.js. Keyed by layout, so a zoom or resize
  // (which bumps R.renderSeq) starts a fresh set.
  const spreads = new Map();

  function spreadWidth(count) {
    const gap = 6;
    const availH = stage.clientHeight - 32;
    const availW = (stage.clientWidth - (wide() ? 140 : 24) - (count - 1) * gap) / Math.max(1, count);
    return Math.floor(Math.max(200, Math.min(availW, availH / R.aspect) * R.zoom));
  }

  function spreadFor(pages, gen) {
    const width = spreadWidth(twoUp() ? 2 : 1);
    const key = `${gen}|${pages.join(",")}|${width}`;
    let entry = spreads.get(key);
    if (!entry) {
      const boxes = pages.map((n) => {
        const box = document.createElement("div");
        box.className = "nl-page";
        box.dataset.page = String(n);
        box.style.width = `${width}px`;
        box.style.aspectRatio = `1 / ${R.aspect}`;
        box.innerHTML = `<canvas></canvas><span class="nl-page-num">${n}</span>`;
        return box;
      });
      const el = document.createElement("div");
      el.className = "nl-spread-inner";
      el.append(...boxes);
      const ready = Promise.all(boxes.map((box) => paint(box.querySelector("canvas"), Number(box.dataset.page), width, gen)));
      entry = { key, pages, el, ready };
      spreads.set(key, entry);
    }
    return entry;
  }

  function dropSpreads(keep = []) {
    for (const [key, entry] of spreads) {
      if (keep.includes(key)) continue;
      entry.el.querySelectorAll("canvas").forEach(release);
      spreads.delete(key);
    }
  }

  async function buildSpread(direction = 0) {
    scroller.hidden = true;
    if (R.observer) { R.observer.disconnect(); R.observer = null; }
    scroller.innerHTML = "";
    spread.hidden = false;
    const gen = R.renderSeq;
    const turnId = ++R.turnSeq;
    const pages = spreadPages();
    const entry = spreadFor(pages, gen);
    // A painted spread swaps in at once; an unpainted one is shown after a moment and
    // finishes in place, so a tap never feels ignored.
    await Promise.race([entry.ready, new Promise((resolve) => setTimeout(resolve, 250))]);
    if (turnId !== R.turnSeq || gen !== R.renderSeq) return;
    const atEnd = pages[pages.length - 1] >= R.pages;
    spread.innerHTML = "";
    entry.el.classList.remove("turn-next", "turn-prev");
    spread.append(entry.el);
    if (atEnd) spread.append(endCard());
    if (direction) {
      void entry.el.offsetWidth;
      entry.el.classList.add(direction > 0 ? "turn-next" : "turn-prev");
    }
    flipButtons.forEach((button) => { button.hidden = false; });
    flipButtons[0].disabled = pages[0] <= 1;
    flipButtons[1].disabled = atEnd;
    updatePageLabel();
    if (atEnd) prefetchNext();
    // Warm the neighbours and forget the rest.
    const step = pages.length;
    const keep = [entry.key];
    for (const first of [pages[pages.length - 1] + 1, pages[0] - step]) {
      if (first < 1 || first > R.pages) continue;
      keep.push(spreadFor(spreadPages(first), gen).key);
    }
    dropSpreads(keep);
  }

  async function paint(canvas, n, cssWidth, seq) {
    if (!R.doc || !canvas) return;
    const previous = renderTasks.get(canvas);
    if (previous) {
      previous.cancel();
      try { await previous.promise; } catch (_) {}
    }
    if (seq !== R.renderSeq || !R.doc) return;
    let page;
    try { page = await R.doc.getPage(n); } catch (_) { return; }
    if (seq !== R.renderSeq) return;
    const base = page.getViewport({ scale: 1 });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let scale = (cssWidth / base.width) * dpr;
    // Phones run out of canvas memory long before they run out of pixels to show.
    const limit = 5e6;
    if (base.width * base.height * scale * scale > limit) scale = Math.sqrt(limit / (base.width * base.height));
    const viewport = page.getViewport({ scale });
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const task = page.render({ canvas, viewport });
    renderTasks.set(canvas, task);
    try {
      await task.promise;
      canvas.parentElement?.classList.add("is-painted");
    } catch (_) {
      /* cancelled by a newer paint */
    } finally {
      if (renderTasks.get(canvas) === task) renderTasks.delete(canvas);
    }
  }

  function release(canvas) {
    const task = renderTasks.get(canvas);
    if (task) task.cancel();
    canvas.width = 0;
    canvas.height = 0;
    canvas.parentElement?.classList.remove("is-painted");
  }

  function updatePageLabel() {
    if (!R.pages) return;
    const pages = R.mode === "book" ? spreadPages() : [R.page];
    rPage.textContent = pages.length > 1 ? `${pages[0]}–${pages[1]} / ${R.pages}` : `${pages[0]} / ${R.pages}`;
    progressBar.style.width = `${(pages[pages.length - 1] / R.pages) * 100}%`;
  }

  let scrollFrame = 0;
  stage.addEventListener("scroll", () => {
    if (R.mode !== "scroll" || scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      const probe = stage.scrollTop + stage.clientHeight * 0.35;
      let current = 1;
      for (const box of scroller.children) {
        if (!box.dataset.page) break;
        if (box.offsetTop <= probe) current = Number(box.dataset.page);
        else break;
      }
      if (current !== R.page) {
        R.page = current;
        updatePageLabel();
        savePage();
        if (R.page >= R.pages - 1) prefetchNext();
      }
    });
  }, { passive: true });

  let saveTimer = 0;
  function savePage() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { if (R.book && R.items[R.index]) remember(R.book, R.items[R.index].code, R.page); }, 600);
  }

  function turn(delta) {
    if (!R.doc) return;
    if (R.mode === "scroll") {
      stage.scrollBy({ top: delta * stage.clientHeight * 0.9, behavior: "smooth" });
      return;
    }
    const step = twoUp() ? 2 : 1;
    const current = spreadPages()[0];
    const next = current + delta * step;
    if (next < 1 || next > R.pages) {
      if (delta > 0 && current + step > R.pages && R.items[R.index + 1]) loadChapter(R.index + 1);
      return;
    }
    R.page = next;
    savePage();
    buildSpread(delta);
  }

  function prefetchNext() {
    const next = R.items[R.index + 1];
    if (!next || bytesCache.has(next.path) || navigator.connection?.saveData) return;
    fetchPdf(next.path, () => {}).then((bytes) => cacheBytes(next.path, bytes)).catch(() => {});
  }

  function updateModeButton() {
    const toBook = R.mode === "scroll";
    modeButton.setAttribute("aria-label", toBook ? "Switch to book view" : "Switch to scroll view");
    modeButton.title = toBook ? "Book view" : "Scroll view";
    modeButton.innerHTML = icon(toBook ? ICON.read : ICON.scroll);
  }

  function downloadChapter() {
    const item = R.items[R.index];
    if (!item) return;
    if (!R.bytes) {
      window.open(fullUrl(item.path), "_blank", "noopener");
      return;
    }
    const name = (R.book ? `${R.book.title} - ${classLabel(R.book.cls)} - ${item.label}` : item.label).replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([R.bytes], { type: "application/pdf" }));
    link.download = `${name}.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  }

  function closeReaderUi() {
    R.seq++;
    teardownDoc();
    stateBox.hidden = true;
    if (reader.open) reader.close();
    document.documentElement.classList.remove("nl-reading");
    document.title = pageTitle;
    if (R.book) renderRecentIfHome();
  }

  function renderRecentIfHome() {
    if (!home.hidden) renderRecent();
    else if (!browse.hidden) render();
  }

  function closeReader() {
    if (history.state && history.state.nl === "read") history.back();
    else {
      const book = R.book;
      closeReaderUi();
      history.replaceState(null, "", urlFor(book ? { book: book.code } : {}));
      if (book) openSheet(book, { push: false });
    }
  }

  const pageTitle = document.title;
  reader.addEventListener("cancel", (event) => { event.preventDefault(); closeReader(); });
  $("[data-nl-reader-close]", reader).addEventListener("click", closeReader);
  chapterSelect.addEventListener("change", () => loadChapter(Number(chapterSelect.value)));
  modeButton.addEventListener("click", () => {
    R.mode = R.mode === "scroll" ? "book" : "scroll";
    store.prefs.mode = R.mode;
    saveStore();
    updateModeButton();
    layout();
  });
  reader.querySelectorAll("[data-nl-zoom]").forEach((button) => button.addEventListener("click", () => {
    R.zoom = Math.min(2.5, Math.max(0.6, +(R.zoom + Number(button.dataset.nlZoom) * 0.2).toFixed(2)));
    layout();
  }));
  $("[data-nl-download]", reader).addEventListener("click", downloadChapter);
  flipButtons.forEach((button) => button.addEventListener("click", () => turn(Number(button.dataset.nlFlip))));

  reader.addEventListener("click", (event) => {
    if (event.target.closest("[data-nl-next-chapter]")) { loadChapter(R.index + 1); return; }
    if (event.target.closest("[data-nl-reader-done]")) { closeReader(); return; }
    if (event.target.closest("[data-nl-retry]")) { loadChapter(R.index, { fresh: true }); return; }
    // In book view a tap on the left or right third of the stage turns the page.
    if (R.mode === "book" && R.doc && event.target.closest(".nl-spread-inner")) {
      const x = event.clientX / stage.clientWidth;
      if (x < 0.33) turn(-1);
      else if (x > 0.67) turn(1);
    }
  });

  let swipe = null;
  stage.addEventListener("pointerdown", (event) => {
    if (R.mode === "book" && event.pointerType !== "mouse") swipe = { x: event.clientX, y: event.clientY, t: Date.now() };
  });
  stage.addEventListener("pointerup", (event) => {
    if (!swipe) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - swipe.t < 600) turn(dx < 0 ? 1 : -1);
    swipe = null;
  });

  reader.addEventListener("keydown", (event) => {
    if (event.target.closest("select, input")) return;
    if (event.key === "ArrowRight" || event.key === "PageDown" || (event.key === " " && R.mode === "book")) { event.preventDefault(); turn(1); }
    else if (event.key === "ArrowLeft" || event.key === "PageUp") { event.preventDefault(); turn(-1); }
    else if ((event.key === "+" || event.key === "=") && !event.ctrlKey) { R.zoom = Math.min(2.5, R.zoom + 0.2); layout(); }
    else if (event.key === "-" && !event.ctrlKey) { R.zoom = Math.max(0.6, R.zoom - 0.2); layout(); }
  });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    if (!reader.open || !R.doc) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 180);
  });

  /* ---------- History ---------- */

  function applyUrl() {
    const { book: code, ch, doc } = readUrl();
    render();
    const book = code && bookByCode.get(code);
    const entry = doc && entryByPath.get(doc);
    if ((book && ch) || entry) {
      const chapterCode = ch && /^\d$/.test(ch) ? pad(ch) : ch;
      if (book) {
        if (sheet.open && sheetBook !== book) closeSheetUi();
        // A reload or a back/forward to the same chapter keeps the reader's place.
        if (!reader.open || R.book !== book) openReader({ book, chapterCode, resume: true });
        else if (R.items[R.index]?.code !== chapterCode) loadChapter(Math.max(0, R.items.findIndex((item) => item.code === chapterCode)));
      } else if (!reader.open || R.entry !== entry) openReader({ entry });
      return;
    }
    if (reader.open) closeReaderUi();
    if (book) {
      if (!sheet.open || sheetBook !== book) openSheet(book);
    } else if (sheet.open) closeSheetUi();
  }

  window.addEventListener("popstate", applyUrl);
  applyUrl();
})();
