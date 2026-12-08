/* Pigsfield NCERT Library.
 *
 * Browses js/data/ncert.js (every NCERT textbook plus twelve collections of other NCERT
 * publications) and reads chapters in place. NCERT does not allow its PDFs to be fetched
 * or framed from another site, so the reader asks the same-origin /api/ncert route
 * (worker/ncert.mjs) for the file and draws it with PDF.js, loaded only when a reader opens.
 * Covers come through the same route, with NCERT's own URL as the fallback.
 * The Rajasthan shelf (js/data/rajasthan.js) adds RSCERT's books, read from DIKSHA through the
 * same route, and RBSE's Rajasthan-only books, which open on RBSE's own site.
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
    Nepali: ["ne", "नेपाली"], Dogri: ["doi", "डोगरी"], Kashmiri: ["ks", "کٲشُر"],
    Persian: ["fa", "فارسی"], Rajasthani: ["raj", "राजस्थानी"]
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
    Sociology: "sociology samajshastra समाजशास्त्र", Arts: "art kala कला", "Physical Education and Well Being": "pe sports khel खेल yoga",
    "Environmental Studies": "evs environmental paryavaran पर्यावरण", "Hamara Rajasthan": "rajasthan gk rajasthan ko jano राजस्थान",
    Computer: "computer it kampyutar कम्प्यूटर", "Physical Education": "pe sports sharirik shiksha खेल"
  };
  const SUBJECT_ORDER = ["Hindi", "English", "Mathematics", "Science", "The World Around Us", "Environmental Studies", "Hamara Rajasthan", "Social Science", "Sanskrit", "Urdu",
    "Physics", "Chemistry", "Biology", "History", "Geography", "Political Science", "Economics", "Accountancy", "Business Studies"];

  const SHELF_NAMES = { textbooks: "Textbooks", vocational: "Vocational", r3: "Third language", rajasthan: "Rajasthan RSCERT RBSE" };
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

  // Rajasthan's own books (js/data/rajasthan.js, written by tools/rajasthan-catalog.mjs) carry
  // their file lists, since DIKSHA and RBSE follow no file-naming rule. They live on their own
  // shelf, so a class shelf stays NCERT only. RBSE's site sits behind a bot firewall that the
  // library's route cannot pass, so its books are links ("offsite"), not reader chapters.
  const RAJASTHAN = window.PF_RAJASTHAN;
  const rjFile = (file) => (file.startsWith("rbse:") ? file : `diksha:${file.replace(/^a\//, "content/assets/")}`);
  for (const [code, cls, subject, language, title, cover, items, extras, source, alias] of RAJASTHAN?.books || []) {
    const book = {
      shelf: "rajasthan", code, cls, title, subject, language, source, alias: alias || "",
      board: source === "rbse" ? "RBSE" : "RSCERT", cover: cover || "",
      rjItems: items, rjExtras: extras, chapterCount: items.length, rawExtras: []
    };
    book.key = `rajasthan:${code}`;
    book.offsite = source === "rbse";
    books.push(book);
    bookByCode.set(code, book);
  }

  /** The reading order: Prelims, the chapters, then answers, glossary and the rest. */
  function contents(book) {
    if (book.contents) return book.contents;
    if (book.rjItems) {
      // Lessons in the book's order, then the whole book and the teacher guide.
      const extraCodes = { "Whole book": "wb", "Teacher guide": "tg" };
      book.contents = [
        ...book.rjItems.map(([label, file], i) => ({ code: pad(i + 1), label, path: rjFile(file) })),
        ...book.rjExtras.map(([label, file], i) => ({ code: extraCodes[label] || `x${i + 1}`, label, path: rjFile(file), extra: true }))
      ];
      return book.contents;
    }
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
  const coverPath = (book) => (book.shelf === "rajasthan" ? book.cover : `${book.base}${book.code}cc.jpg`);
  const zipUrl = (book) => `${NCERT}${book.base}${book.code}dd.zip`;
  const ncertPage = (book) => `${NCERT}${PAGE_PHP[book.shelf]}?${book.code}=0-${book.chapterCount}`;
  const apiUrl = (path) => `/api/ncert?p=${encodeURIComponent(path)}`;
  const fullUrl = (pathOrUrl) => {
    if (/^https?:/i.test(pathOrUrl)) return pathOrUrl;
    if (pathOrUrl.startsWith("rbse:")) return RAJASTHAN.files.rbse + pathOrUrl.slice(5);
    if (pathOrUrl.startsWith("diksha:")) return RAJASTHAN.files.diksha + pathOrUrl.slice(7);
    return NCERT + pathOrUrl;
  };
  /** Where a file comes from, in the words the reader's buttons use. */
  const hostName = (path) => (path.startsWith("diksha:") ? "DIKSHA" : "ncert.nic.in");
  /** A book's page at its publisher: NCERT's book page or DIKSHA's. */
  function sourcePage(book) {
    if (book.shelf !== "rajasthan") return ncertPage(book);
    return `https://diksha.gov.in/play/${book.rjExtras.length || book.rjItems.length > 1 ? "collection" : "content"}/${book.source}`;
  }
  /** A cover image, or nothing (RBSE publishes none): the tinted title tile shows instead. */
  // A Rajasthan cover is Pigsfield's own file (assets/rajasthan/, from tools/rajasthan-covers.py).
  const coverSrc = (book) => (book.shelf === "rajasthan" ? `../${book.cover}` : apiUrl(coverPath(book)));
  const coverImg = (book, width, height, alt = "", lazy = true) => (coverPath(book)
    ? `<img src="${esc(coverSrc(book))}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ""} decoding="async" width="${width}" height="${height}" referrerpolicy="no-referrer">`
    : "");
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
      book.hay = fold(`${book.title} ${book.alias || ""} ${book.subject} ${SUBJECT_WORDS[book.subject] || ""} ${book.language} ${native || ""} ${book.code} ${SHELF_NAMES[book.shelf]}`);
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

  // rjc narrows the Rajasthan shelf to a class range ("1-5"); it rides in ?class= there.
  const state = { where: "", rjc: "", lang: store.prefs.lang || "hi-en", subject: "", section: "", q: "", limit: PAGE_SIZE };
  const RJ_RANGES = [["1-5", "Class 1 to 5"], ["6-8", "Class 6 to 8"], ["9-12", "Class 9 to 12"]];

  function readUrl() {
    const params = new URLSearchParams(location.search);
    const cls = params.get("class");
    const shelf = params.get("shelf");
    const collection = params.get("collection");
    state.rjc = "";
    if (collection && collectionById.has(collection)) state.where = `c:${collection}`;
    else if (shelf === "vocational" || shelf === "r3") state.where = shelf;
    else if (shelf === "rajasthan" && RAJASTHAN) {
      state.where = shelf;
      if (cls && /^\d{1,2}(-\d{1,2})?$/.test(cls)) state.rjc = cls;
    } else if (cls && /^(all|\d{1,2}(-\d{1,2})?)$/.test(cls)) state.where = cls;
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
    else if (where === "rajasthan") {
      params.set("shelf", where);
      if (state.rjc) params.set("class", state.rjc);
    } else if (where) params.set("class", where);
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
    if (where === "rajasthan") {
      const range = state.rjc ? classRange(state.rjc) : null;
      return books.filter((book) => book.shelf === where && (!range || range.includes(book.cls)));
    }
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
    if (where === "rajasthan") return "Rajasthan books";
    const [from, to] = where.split("-");
    return to ? `Class ${from} to ${to}` : `Class ${from}`;
  }

  function whereOptions() {
    const option = (value, label) => `<option value="${esc(value)}"${state.where === value ? " selected" : ""}>${esc(label)}</option>`;
    const classes = Array.from({ length: 12 }, (_, i) => option(String(i + 1), `Class ${i + 1}`)).join("");
    const range = /^\d+-\d+$/.test(state.where) ? option(state.where, whereLabel()) : "";
    return `<optgroup label="Textbooks">${option("all", "All classes")}${range}${classes}</optgroup>`
      + `<optgroup label="Shelves">${option("vocational", "Vocational")}${option("r3", "Third language")}${RAJASTHAN ? option("rajasthan", "Rajasthan books") : ""}</optgroup>`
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
    // Rajasthan's language books (Sanskrit, Gujarati, Urdu...) are subjects of their own, not
    // translations of a Hindi or English book, so that shelf lists every language.
    const rajasthan = state.where === "rajasthan";
    if (!rajasthan && state.lang !== "all" && state.lang !== "hi-en" && !pool.some((book) => matchesLanguage(book))) state.lang = "hi-en";
    let inLanguage = rajasthan ? pool : pool.filter((book) => matchesLanguage(book));
    if (!inLanguage.length && pool.length) {
      // Vocational and third-language shelves have no Hindi + English pair for every book.
      inLanguage = pool;
    }
    const subjects = [...new Set(inLanguage.map((book) => book.subject))].sort((a, b) => subjectRank(a) - subjectRank(b) || a.localeCompare(b));
    if (state.subject && !subjects.includes(state.subject)) state.subject = "";
    const list = sortBooks(inLanguage.filter((book) => !state.subject || book.subject === state.subject));

    const subjectPick = pickHtml("subject", "Subject", `<option value="">All subjects</option>${subjects.map((subject) => `<option value="${esc(subject)}"${state.subject === subject ? " selected" : ""}>${esc(subject)}</option>`).join("")}`);
    const rangePick = rajasthan
      ? pickHtml("rjc", "Classes", `<option value="">All classes</option>${RJ_RANGES.map(([value, label]) => `<option value="${value}"${state.rjc === value ? " selected" : ""}>${label}</option>`).join("")}`)
      : "";
    let html = toolbar(rangePick + (rajasthan ? "" : pickHtml("lang", "Language", languageOptions(pool))) + subjectPick);
    if (rajasthan) {
      html += `<p class="nl-intro">Rajasthan's own textbooks: RSCERT's books for Class 1 to 8, read here from <a href="https://diksha.gov.in/" target="_blank" rel="noopener noreferrer">DIKSHA</a>, and the Rajasthan-only books for Class 9 to 12 from <a href="${esc(RAJASTHAN.files.rbseList)}" target="_blank" rel="noopener noreferrer">RBSE's book list</a>, which open on RBSE's site. Every other subject uses the NCERT book on the <a href="?class=all" data-nl-class-link>class shelves</a>.</p>`;
    }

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
    const meta = [showClass || state.where === "all" || state.where === "rajasthan" || state.q ? classLabel(book.cls) : "", book.subject, book.language === book.subject ? "" : book.language, state.q ? book.board : ""].filter(Boolean).join(" · ");
    if (book.offsite) return offsiteCard(book, meta);
    return `<a class="nl-book" href="${esc(urlFor({ book: book.code }))}" data-nl-book="${esc(book.code)}">`
      + `<span class="nl-cover" style="--nl-hue:${hue(book.subject)}"><span class="nl-cover-fallback" aria-hidden="true"><b>${esc(book.title)}</b><small>${esc(classLabel(book.cls))}</small></span>`
      + coverImg(book, 240, 320)
      + `${chapter ? `<span class="nl-badge">${esc(chapter.n ? `Ch ${chapter.n}` : chapter.label)}</span>` : ""}</span>`
      + `<span class="nl-book-title">${esc(book.title)}</span><span class="nl-book-meta">${esc(meta)}</span></a>`;
  }

  /** RBSE publishes no cover images, so its books get a drawn one: board, title, class. */
  const madeCover = (book, size = "", inside = "") => `<span class="nl-cover nl-cover-made${size}" style="--nl-hue:${hue(book.subject)}">`
    + `<small aria-hidden="true">${esc(book.board)}</small><b aria-hidden="true">${esc(book.title)}</b><small aria-hidden="true">${esc(classLabel(book.cls))}</small>${inside}</span>`;

  /** An RBSE book is its PDF on RBSE's site. The card opens it; on the cover, a read symbol
   *  marks that, and a download button beside it saves the PDF (where the browser allows a
   *  download from another site). The button sits outside the card link, over the cover. */
  function offsiteCard(book, meta) {
    const pdf = fullUrl(contents(book)[0].path);
    return `<div class="nl-book-wrap">`
      + `<a class="nl-book" href="${esc(pdf)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(`Read ${book.title}, ${meta}, PDF on RBSE's site`)}">`
      + madeCover(book, "", `<span class="nl-cover-act nl-cover-read" title="Read">${icon(ICON.read)}</span>`)
      + `<span class="nl-book-title">${esc(book.title)}</span><span class="nl-book-meta">${esc(meta)}</span></a>`
      + `<a class="nl-cover-act nl-cover-dl" href="${esc(pdf)}" download target="_blank" rel="noopener noreferrer" title="Download" aria-label="${esc(`Download ${book.title} PDF`)}">${icon(ICON.download)}</a>`
      + `</div>`;
  }



  function renderRecent() {
    const slot = $("[data-nl-recent]", home);
    const recent = store.recent.map((item) => ({ item, book: bookByCode.get(item.code) })).filter((entry) => entry.book).slice(0, 6);
    if (!recent.length) { slot.innerHTML = ""; return; }
    slot.innerHTML = `<section class="nl-block nl-recent"><h2 class="nl-h2">Continue reading</h2><div class="nl-recent-row">${recent.map(({ item, book }) => {
      const chapter = contents(book).find((entry) => entry.code === item.ch);
      return `<a class="nl-recent-card" href="${esc(urlFor({ book: book.code, ch: item.ch }))}" data-nl-resume="${esc(book.code)}" data-ch="${esc(item.ch)}">`
        + `<span class="nl-cover nl-cover-sm" style="--nl-hue:${hue(book.subject)}"><span class="nl-cover-fallback" aria-hidden="true"><b>${esc(book.title)}</b></span>${coverImg(book, 120, 160)}</span>`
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
    // A book named by the whole phrase ("hamara rajasthan") comes before one that only holds
    // its words somewhere (every Rajasthan book says "rajasthan", and Hamara Parivesh "hamara").
    const phrase = words.length > 1 ? words.join(" ") : "";
    const named = (book) => fold(`${book.title} ${book.alias || ""} ${book.subject}`).includes(phrase);
    const ranked = phrase ? [...bookHits.filter(named), ...bookHits.filter((book) => !named(book))] : bookHits;
    // A book listed on two shelves (a vocational book is also a textbook) appears once.
    const seen = new Set();
    const uniqueBooks = ranked.filter((book) => (seen.has(book.code) ? false : seen.add(book.code)));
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
      go({ where: "", rjc: "", subject: "", section: "", q: "" }, { push: true });
      return;
    }
    if (target.closest("[data-nl-class-link]")) {
      event.preventDefault();
      go({ where: "all", rjc: "", subject: "", section: "", q: "" }, { push: true });
      return;
    }
    const tile = target.closest("a.nl-class, a.nl-shelf, a.nl-collection, a[data-nl-shelf-link]");
    if (tile) {
      event.preventDefault();
      const params = new URL(tile.href).searchParams;
      const collection = params.get("collection");
      const shelf = params.get("shelf");
      go({
        where: collection ? `c:${collection}` : shelf || params.get("class"),
        rjc: shelf === "rajasthan" ? params.get("class") || "" : "",
        subject: "", section: "", q: ""
      }, { push: true });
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
    if (name === "where") go({ where: pick.value, rjc: "", subject: "", section: "" });
    else if (name === "rjc") go({ rjc: pick.value, subject: "" });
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
    const rajasthan = book.shelf === "rajasthan";
    // A Rajasthan book's whole-book PDF is a button beside "Start reading", like NCERT's ZIP.
    const whole = rajasthan && chapters.length > 1 ? list.find((item) => item.code === "wb") : null;
    // An RBSE book opens on RBSE's site; its one button says so, and nothing else is needed.
    const offsite = book.offsite ? fullUrl(list[0].path) : "";
    const extras = list.filter((item) => item.extra && item !== whole);
    const secondary = rajasthan
      ? (whole ? `<button class="button ghost" type="button" data-nl-open="wb">${icon(ICON.read)}Whole book</button>` : "")
      : `<a class="button ghost" href="${esc(zipUrl(book))}" rel="noopener noreferrer">${icon(ICON.download)}Whole book (ZIP)</a>`;
    const where = rajasthan ? "DIKSHA" : "ncert.nic.in";

    sheetTitle.textContent = book.title;
    sheetBody.innerHTML = `<div class="nl-sheet-head">`
      + (book.offsite ? madeCover(book, " nl-cover-md")
        : `<span class="nl-cover nl-cover-md" style="--nl-hue:${hue(book.subject)}"><span class="nl-cover-fallback" aria-hidden="true"><b>${esc(book.title)}</b></span>${coverImg(book, 240, 320, `Cover of ${book.title}`, false)}</span>`)
      + `<div class="nl-sheet-info"><p class="nl-sheet-meta">${esc([classLabel(book.cls), book.subject, book.language === book.subject ? "" : langName(book.language), rajasthan ? book.board : ""].filter(Boolean).join(" · "))}</p>`
      + `<div class="nl-sheet-actions">`
      + (offsite ? `<a class="button" href="${esc(offsite)}" target="_blank" rel="noopener noreferrer">${icon(ICON.external)}Open on RBSE's site</a>`
        : resume ? `<button class="button" type="button" data-nl-open="${esc(resume.code)}" data-nl-resume-page>${icon(ICON.read)}Continue ${esc(resume.n ? `${rajasthan ? "lesson" : "chapter"} ${resume.n}` : resume.label)}</button>`
        : first ? `<button class="button" type="button" data-nl-open="${esc(first.code)}">${icon(ICON.read)}Start reading</button>` : "")
      + (offsite ? "" : secondary
      + `<a class="icon-button nl-sheet-ext" href="${esc(sourcePage(book))}" target="_blank" rel="noopener noreferrer" aria-label="Open this book on ${where}" title="${where}">${icon(ICON.external)}</a>`)
      + `</div></div></div>`
      + (chapters.length < 2 ? "" : `<h3 class="nl-h3">${rajasthan ? "Lessons" : "Chapters"}</h3>`)
      + (chapters.length < 2 ? "" : numbered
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
  const bufferedBar = $("[data-nl-buffered]", reader);
  const original = $("[data-nl-original]", reader);
  const modeButton = $("[data-nl-mode]", reader);
  const flipButtons = [...reader.querySelectorAll("[data-nl-flip]")];

  const R = {
    book: null, entry: null, items: [], index: 0, task: null, doc: null, bytes: null, pages: 0, page: 1,
    mode: store.prefs.mode || (window.matchMedia("(min-width: 64rem)").matches ? "book" : "scroll"),
    zoom: 1, seq: 0, renderSeq: 0, turnSeq: 0, rendered: new Set(), observer: null, aspect: 1.414,
    download: null, streamDone: true, opening: false, rangeAbort: null, rangeFailCallbacks: new Set()
  };
  let swipe = null;
  let swipeRaf = 0;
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

  function updateBufferUi(pct, { done = false } = {}) {
    if (!bufferedBar) return;
    bufferedBar.style.width = `${done ? 100 : Math.min(100, Math.max(0, pct))}%`;
    bufferedBar.classList.toggle("is-done", done);
  }

  function isAtSpreadEnd() {
    if (!R.pages) return false;
    if (R.mode === "scroll") return R.page >= R.pages - 1;
    const pages = spreadPages();
    return pages[pages.length - 1] >= R.pages;
  }

  async function loadChapter(index, { push = false, page = 1, fresh = false } = {}) {
    const item = R.items[index];
    if (!item) return;
    const seq = ++R.seq;
    R.index = index;
    chapterSelect.value = String(index);
    original.href = fullUrl(item.path);
    original.setAttribute("aria-label", `Open the original on ${hostName(item.path)}`);
    original.title = hostName(item.path);
    const url = urlFor(chapterUrlParams(item));
    if (push) history.pushState({ nl: "read" }, "", url);
    else history.replaceState(history.state, "", url);

    teardownDoc();
    showState(`<div class="nl-skeleton" aria-hidden="true"></div><p class="nl-loading">Opening ${esc(item.label)}… <span data-nl-pct></span></p>`);
    try {
      const cached = fresh ? null : bytesCache.get(item.path);
      R.download = new AbortController();
      let bgPct = cached ? 100 : 0;
      const source = cached
        ? { transport: null, bytes: cached }
        : await openChapterSource(item.path, {
            fresh,
            signal: R.download.signal,
            onProgress: (pct) => {
              if (seq !== R.seq) return;
              bgPct = pct;
              const slot = $("[data-nl-pct]", stateBox);
              if (slot) slot.textContent = `${pct}%`;
              if (stateBox.hidden && !R.streamDone) updateBufferUi(pct);
            },
            onComplete: (fullBytes) => {
              if (seq !== R.seq) return;
              R.bytes = fullBytes;
              R.streamDone = true;
              bgPct = 100;
              cacheBytes(item.path, fullBytes);
              updateBufferUi(100, { done: true });
              if (isAtSpreadEnd()) prefetchNext();
            },
            onStreamStall: (pct) => {
              if (seq !== R.seq) return;
              bgPct = pct;
              if (stateBox.hidden && !R.streamDone) updateBufferUi(pct);
            },
            onRangeError: (err) => {
              if (seq !== R.seq) return;
              if (R.rangeAbort) R.rangeAbort(err);
              for (const notify of [...R.rangeFailCallbacks]) notify(err);
            }
          });
      if (seq !== R.seq) return;
      R.streamDone = !source.transport;
      const { lib, wasmUrl } = await loadPdfjs();
      if (seq !== R.seq) return;
      const docOpts = { wasmUrl, isOffscreenCanvasSupported: true, isEvalSupported: false, enableXfa: false };
      const task = source.transport
        ? lib.getDocument({ ...docOpts, length: source.total, range: source.transport, rangeChunkSize: RANGE_CHUNK_SIZE, disableAutoFetch: true })
        : lib.getDocument({ ...docOpts, data: source.bytes.slice() });
      R.task = task;
      const doc = await task.promise;
      if (seq !== R.seq) { try { task.destroy(); } catch (_) {} return; }
      R.doc = doc;
      R.pages = doc.numPages;
      R.page = Math.min(Math.max(1, page), R.pages);
      const first = await doc.getPage(R.page);
      if (seq !== R.seq) return;
      const viewport = first.getViewport({ scale: 1 });
      R.aspect = viewport.height / viewport.width;

      if (!source.transport) {
        R.bytes = source.bytes;
        R.streamDone = true;
        cacheBytes(item.path, source.bytes);
        updateBufferUi(100, { done: true });
        if (R.book) remember(R.book, item.code, R.page);
        stateBox.hidden = true;
        layout();
      } else {
        // Keep the opening skeleton until the target page finishes painting, then reveal
        // immediately while the rest of the chapter continues loading in the background.
        R.opening = true;
        let openRejected = false;
        const failBeforeOpen = new Promise((_, reject) => {
          R.rangeAbort = (err) => {
            if (!stateBox.hidden && !openRejected) { openRejected = true; reject(err); }
          };
        });
        const firstPaint = layout();
        await Promise.race([firstPaint, failBeforeOpen]);
        if (seq !== R.seq) return;
        R.opening = false;
        R.rangeAbort = null;
        if (R.book) remember(R.book, item.code, R.page);
        stateBox.hidden = true;
        if (R.mode === "book") flipButtons.forEach((button) => { button.hidden = false; });
        updateBufferUi(bgPct, { done: R.streamDone });
      }
      document.title = `${item.label} · ${readerTitleFor().title} | NCERT Library`;
    } catch (error) {
      bytesCache.delete(item.path);
      if (seq !== R.seq) return;
      teardownDoc({ keepSeq: true });
      const href = fullUrl(item.path);
      const host = hostName(item.path);
      const publisher = item.path.startsWith("diksha:") ? "DIKSHA" : "NCERT";
      const what = R.book?.shelf !== "rajasthan" ? "chapter" : item.extra || R.items.length === 1 ? "book" : "lesson";
      const why = error && error.status === 404
        ? `${publisher} does not have this file at the moment.`
        : `${publisher}'s server did not send it. It may be busy; try again, or open it on ${host}.`;
      showState(`<div class="nl-error"><strong>This ${what} would not open here</strong><p>${why}</p><div class="nl-error-actions"><button class="button" type="button" data-nl-retry>Try again</button><a class="button ghost" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${icon(ICON.external)}Open on ${esc(host)}</a></div></div>`);
    }
  }

  const CACHE_BYTES_LIMIT = 24 * 1024 * 1024;
  function cacheBytes(path, bytes) {
    if (!bytes || bytes.byteLength > CACHE_BYTES_LIMIT) return;
    bytesCache.set(path, bytes);
    while (bytesCache.size > 3) bytesCache.delete(bytesCache.keys().next().value);
  }

  // NCERT's server is slow and sometimes stops mid-file. Short chapters, warm cache hits, and
  // streams already >= 65% done inside PROGRESSIVE_GRACE_MS finish in one pass with zero extra
  // Range requests; slower or larger files switch to Range streaming so reading starts early.
  const STALL_MS = 30000;
  const PROGRESSIVE_MIN_BYTES = 512 * 1024;
  const PROGRESSIVE_GRACE_MS = 900;
  const RANGE_CHUNK_SIZE = 262144;
  const STREAM_WAIT_MS = 700;
  // Range requests fetch bytes the full download is also bringing, so they are only worth it
  // when that download is slow. A file due within this long is simply waited for.
  const FINISH_SOON_MS = 2500;

  function checkPdfHeader(bytes, length) {
    if (length < 4 || bytes[0] !== 0x25 || bytes[1] !== 0x50 || bytes[2] !== 0x44 || bytes[3] !== 0x46) {
      throw Object.assign(new Error("Not a PDF"), { status: 415 });
    }
  }

  function createByteStore(total) {
    const buf = new Uint8Array(total);
    const intervals = [];
    let loaded = 0;

    function addInterval(a, b) {
      if (a >= b) return;
      let start = a;
      let end = b;
      const next = [];
      let inserted = false;
      for (const [s, e] of intervals) {
        if (e < start) {
          next.push([s, e]);
        } else if (end < s) {
          if (!inserted) { next.push([start, end]); inserted = true; }
          next.push([s, e]);
        } else {
          start = Math.min(start, s);
          end = Math.max(end, e);
        }
      }
      if (!inserted) next.push([start, end]);
      intervals.length = 0;
      loaded = 0;
      for (const item of next) {
        intervals.push(item);
        loaded += item[1] - item[0];
      }
    }

    return {
      buf,
      streamPos: 0,
      write(offset, chunk) {
        if (!chunk || !chunk.byteLength || offset >= total) return 0;
        const maxCopy = Math.min(chunk.byteLength, total - offset);
        buf.set(maxCopy === chunk.byteLength ? chunk : chunk.subarray(0, maxCopy), offset);
        addInterval(offset, offset + maxCopy);
        return maxCopy;
      },
      has(begin, end) {
        if (begin >= end) return true;
        return intervals.some(([s, e]) => s <= begin && end <= e);
      },
      firstMissing(begin, end) {
        let cur = begin;
        for (const [s, e] of intervals) {
          if (e <= cur) continue;
          if (s > cur) break;
          cur = e;
          if (cur >= end) return null;
        }
        let tail = end;
        for (let i = intervals.length - 1; i >= 0; i--) {
          const [s, e] = intervals[i];
          if (s >= tail) continue;
          if (e < tail) break;
          tail = s;
        }
        return cur < tail ? [cur, tail] : null;
      },
      pct() { return total ? Math.min(99, Math.round((loaded / total) * 100)) : 0; },
      complete() { return intervals.length === 1 && intervals[0][0] === 0 && intervals[0][1] === total; }
    };
  }

  async function openWithStall(url, { cache = "default", headers = {}, signal = null } = {}) {
    const controller = new AbortController();
    const onAbort = () => controller.abort();
    if (signal) {
      if (signal.aborted) controller.abort();
      else signal.addEventListener("abort", onAbort, { once: true });
    }
    let timer = 0;
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => controller.abort(), STALL_MS); };
    const disarm = () => {
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", onAbort);
    };
    arm();
    try {
      const response = await fetch(url, { signal: controller.signal, cache, headers });
      if (!response.ok || !response.body) throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status });
      return { response, arm, disarm, signal: controller.signal };
    } catch (error) {
      disarm();
      throw error;
    }
  }

  async function drainStream(conn, onChunk) {
    const reader = conn.reader || conn.response.body.getReader();
    try {
      for (;;) {
        conn.arm();
        const { done, value } = await reader.read();
        if (done) break;
        if (onChunk(value) === false) {
          try { await reader.cancel(); } catch (_) {}
          break;
        }
      }
    } finally {
      conn.disarm();
    }
  }

  async function readFullStream(initialRes, onProgress) {
    const total = Number(initialRes.response.headers.get("Content-Length")) || 0;
    const chunks = [];
    let received = 0;
    await drainStream(initialRes, (value) => {
      chunks.push(value);
      received += value.byteLength;
      if (total) onProgress(Math.min(99, Math.round((received / total) * 100)));
    });
    if (total && received !== total) throw new Error(`Short read ${received}/${total}`);
    const bytes = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    checkPdfHeader(bytes, received);
    return bytes;
  }

  async function openChapterSource(path, { fresh = false, signal = null, onProgress, onComplete, onStreamStall, onRangeError } = {}) {
    try {
      return await openChapterSourceOnce(path, fresh, signal, { onProgress, onComplete, onStreamStall, onRangeError });
    } catch (error) {
      if ((signal && signal.aborted) || (error && error.status && error.status < 500)) throw error;
      return await openChapterSourceOnce(path, true, signal, { onProgress, onComplete, onStreamStall, onRangeError });
    }
  }

  async function openChapterSourceOnce(path, fresh, signal, { onProgress, onComplete, onStreamStall, onRangeError }) {
    const conn = await openWithStall(apiUrl(path), { cache: fresh ? "reload" : "default", signal });
    const response = conn.response;
    const total = Number(response.headers.get("Content-Length")) || 0;
    const acceptRanges = /\bbytes\b/i.test(response.headers.get("Accept-Ranges") || "");
    conn.reader = response.body.getReader();

    if (!total || !acceptRanges || total <= PROGRESSIVE_MIN_BYTES) {
      const bytes = await readFullStream(conn, onProgress);
      return { transport: null, bytes };
    }

    const store = createByteStore(total);
    const pdfjsReady = loadPdfjs();
    let aborted = false;
    let graceElapsed = false;
    let activating = false;
    let streamActive = true;
    let streamFailed = false;
    let transport = null;
    let resolved = false;
    let lastPct = -1;
    let graceTimer = 0;
    let firstByteAt = 0;
    const activeBegins = new Set();
    const streamWaiters = new Set();
    const inFlightRanges = new Map();

    const onParentAbort = () => { aborted = true; clearTimeout(graceTimer); streamWaiters.clear(); };
    if (signal) signal.addEventListener("abort", onParentAbort, { once: true });

    const emitPct = (force = false) => {
      const pct = store.pct();
      if (force || pct !== lastPct) {
        lastPct = pct;
        onProgress?.(pct);
      }
    };

    const flushWaiters = (done = false) => {
      for (const waiter of [...streamWaiters]) {
        if (done || aborted || store.has(waiter.begin, waiter.end)) {
          streamWaiters.delete(waiter);
          clearTimeout(waiter.timer);
          waiter.resolve();
        }
      }
    };

    const waitForStream = (begin, end, ms) => new Promise((resolve) => {
      if (aborted || streamFailed || !streamActive || store.has(begin, end)) { resolve(); return; }
      const waiter = { begin, end, resolve: () => resolve(), timer: 0 };
      waiter.timer = setTimeout(() => { streamWaiters.delete(waiter); resolve(); }, ms);
      streamWaiters.add(waiter);
    });

    const deliver = (begin, end) => {
      if (aborted || !transport || !activeBegins.delete(begin)) return;
      transport.onDataRange(begin, store.buf.slice(begin, end));
    };

    async function fetchRangeOnce(start, stop) {
      const req = await openWithStall(apiUrl(path), {
        signal,
        headers: { Range: `bytes=${start}-${stop - 1}` }
      });
      const isPartial = req.response.status === 206;
      let cursor = isPartial ? start : 0;
      await drainStream(req, (value) => {
        if (isPartial) {
          cursor += store.write(cursor, value);
        } else {
          const endOffset = cursor + value.byteLength;
          if (endOffset > start) store.write(Math.max(start, cursor), value.subarray(Math.max(0, start - cursor)));
          cursor = endOffset;
        }
        emitPct();
        // Cancel only when reading past the end of a full 200 fallback; 206 closes naturally on EOF.
        if (!isPartial && cursor >= stop) return false;
      });
      return cursor;
    }

    async function ensureRangeFetched(start, stop) {
      const key = `${start}:${stop}`;
      if (inFlightRanges.has(key)) return inFlightRanges.get(key);
      const run = (async () => {
        try {
          await fetchRangeOnce(start, stop);
        } catch (error) {
          if (aborted) throw error;
          await fetchRangeOnce(start, stop);
        }
        if (!store.has(start, stop)) throw new Error(`Short range ${start}-${stop}`);
      })().finally(() => inFlightRanges.delete(key));
      inFlightRanges.set(key, run);
      return run;
    }

    async function handleRangeRequest(rawBegin, rawEnd) {
      const begin = Math.max(0, rawBegin);
      const end = Math.min(total, rawEnd);
      if (aborted || begin >= end) return;
      activeBegins.add(begin);
      if (store.has(begin, end)) {
        queueMicrotask(() => deliver(begin, end));
        return;
      }
      if (streamActive && !streamFailed && begin <= store.streamPos + 131072 && end - store.streamPos <= RANGE_CHUNK_SIZE) {
        await waitForStream(begin, end, STREAM_WAIT_MS);
        if (aborted) return;
        if (store.has(begin, end)) { deliver(begin, end); return; }
      }
      try {
        while (!aborted && !store.has(begin, end)) {
          const miss = store.firstMissing(begin, end);
          if (!miss) break;
          await ensureRangeFetched(miss[0], miss[1]);
        }
        deliver(begin, end);
      } catch (error) {
        activeBegins.delete(begin);
        if (!aborted) onRangeError?.(error);
      }
    }

    return await new Promise((resolveInitial, rejectInitial) => {
      const settleBytes = () => {
        if (resolved) return;
        resolved = true;
        clearTimeout(graceTimer);
        if (signal) signal.removeEventListener("abort", onParentAbort);
        resolveInitial({ transport: null, bytes: store.buf });
      };

      const activateProgressive = async () => {
        if (resolved || aborted || transport || activating) return;
        if (store.streamPos < 4 || store.streamPos / total >= 0.65) return;
        const rate = store.streamPos / Math.max(1, Date.now() - firstByteAt);
        if ((total - store.streamPos) / rate < FINISH_SOON_MS) return;
        activating = true;
        try {
          checkPdfHeader(store.buf, store.streamPos);
          const { lib } = await pdfjsReady;
          if (resolved || aborted) return;
          if (store.streamPos >= total) { settleBytes(); return; }
          const initEnd = store.streamPos;
          class HybridTransport extends lib.PDFDataRangeTransport {
            constructor(len, initData) { super(len, initData); }
            requestDataRange(begin, end) { handleRangeRequest(begin, end); }
            abort() { aborted = true; activeBegins.clear(); streamWaiters.clear(); super.abort(); }
          }
          transport = new HybridTransport(total, store.buf.slice(0, initEnd));
          resolved = true;
          resolveInitial({ transport, total });
        } finally {
          activating = false;
        }
      };

      const triggerProgressive = () => {
        graceElapsed = true;
        activateProgressive().catch((err) => { if (!resolved) { resolved = true; rejectInitial(err); } });
      };
      graceTimer = setTimeout(triggerProgressive, PROGRESSIVE_GRACE_MS);

      async function pumpWithGrace(activeConn, expectedStart = 0) {
        let skip = expectedStart;
        await drainStream(activeConn, (value) => {
          let chunk = value;
          if (skip > 0) {
            if (chunk.byteLength <= skip) { skip -= chunk.byteLength; return; }
            chunk = chunk.subarray(skip);
            skip = 0;
          }
          const written = store.write(store.streamPos, chunk);
          if (!firstByteAt) firstByteAt = Date.now();
          store.streamPos += written;
          if (store.streamPos >= 4) checkPdfHeader(store.buf, store.streamPos);
          if (graceElapsed && !resolved && !transport) triggerProgressive();
          if (transport && written > 0) {
            transport.onDataProgressiveRead(store.buf.slice(store.streamPos - written, store.streamPos));
          }
          flushWaiters(false);
          emitPct();
        });
      }

      async function pumpResumable(activeConn, expectedStart = 0) {
        try {
          await pumpWithGrace(activeConn, expectedStart);
        } catch (error) {
          // A truncated TCP/HTTP stream throws inside reader.read() in browsers; keep received bytes
          // and let the caller resume from store.streamPos unless nothing arrived or the PDF failed validation.
          if (aborted || store.streamPos === 0 || (error && error.status && error.status < 500)) throw error;
        }
      }

      (async () => {
        try {
          await pumpResumable(conn, 0);
          let attempts = 0;
          while (!aborted && store.streamPos < total && attempts < 3) {
            attempts++;
            const resumeFrom = store.streamPos;
            try {
              const resumeConn = await openWithStall(apiUrl(path), {
                signal,
                headers: { Range: `bytes=${resumeFrom}-${total - 1}` }
              });
              const isPartial = resumeConn.response.status === 206;
              const cr = isPartial ? /^bytes (\d+)-/i.exec(resumeConn.response.headers.get("Content-Range") || "") : null;
              const skip = cr ? Math.max(0, resumeFrom - Number(cr[1])) : (isPartial ? 0 : resumeFrom);
              await pumpResumable(resumeConn, skip);
            } catch (error) {
              if (aborted || (error && error.status && error.status < 500) || attempts >= 3) throw error;
            }
          }
          if (aborted) return;
          if (store.streamPos < total) throw new Error(`Short read ${store.streamPos}/${total}`);
          streamActive = false;
          flushWaiters(true);
          if (!resolved) {
            settleBytes();
            return;
          }
          transport.onDataProgressiveDone();
          if (signal) signal.removeEventListener("abort", onParentAbort);
          onComplete?.(store.buf);
        } catch (error) {
          streamActive = false;
          streamFailed = true;
          flushWaiters(true);
          clearTimeout(graceTimer);
          if (signal) signal.removeEventListener("abort", onParentAbort);
          if (!resolved) {
            resolved = true;
            rejectInitial(error);
          } else if (!aborted) {
            onStreamStall?.(store.pct());
          }
        }
      })();
    });
  }

  async function fetchPdf(path, onProgress, { fresh = false, signal = null } = {}) {
    const fetchOnce = async (forceFresh) => {
      const conn = await openWithStall(apiUrl(path), { cache: forceFresh ? "reload" : "default", signal });
      conn.reader = conn.response.body.getReader();
      return await readFullStream(conn, onProgress);
    };
    try {
      return await fetchOnce(fresh);
    } catch (error) {
      if ((signal && signal.aborted) || (error && error.status && error.status < 500)) throw error;
      return fetchOnce(true);
    }
  }

  function teardownDoc({ keepSeq = false } = {}) {
    if (!keepSeq && R.rangeAbort) R.rangeAbort = null;
    R.rangeFailCallbacks.clear();
    swipe = null;
    if (swipeRaf) { cancelAnimationFrame(swipeRaf); swipeRaf = 0; }
    reader.dataset.zoomed = "0";
    if (R.download) { R.download.abort(); R.download = null; }
    R.renderSeq++;
    R.opening = false;
    R.streamDone = true;
    dropSpreads();
    if (R.observer) { R.observer.disconnect(); R.observer = null; }
    R.rendered.clear();
    scroller.innerHTML = "";
    spread.innerHTML = "";
    if (R.task) { try { R.task.destroy(); } catch (_) {} }
    R.task = null;
    R.doc = null;
    R.bytes = null;
    R.pages = 0;
    rPage.textContent = "";
    updateBufferUi(0, { done: true });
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
    if (!R.doc) return Promise.resolve();
    R.renderSeq++;
    dropSpreads();
    reader.dataset.mode = R.mode;
    reader.dataset.zoomed = R.zoom > 1.01 ? "1" : "0";
    reader.style.setProperty("--nl-zoom", String(R.zoom));
    if (R.mode === "scroll") return buildScroll();
    return buildSpread();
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
    const target = scroller.querySelector(`[data-page="${R.page}"]`) || scroller.querySelector(".nl-page");
    let firstPaint = Promise.resolve();
    if (target) {
      const targetNum = Number(target.dataset.page);
      R.rendered.add(targetNum);
      firstPaint = paint(target.querySelector("canvas"), targetNum, target.clientWidth, seq);
    }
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
    stage.scrollTop = target && R.page > 1 ? target.offsetTop - 12 : 0;
    updatePageLabel();
    return firstPaint;
  }

  /** The item the reader moves on to. A Rajasthan book's lessons do not run on into its
   *  whole-book PDF or teacher guide, which repeat them. */
  function nextItem() {
    const next = R.items[R.index + 1];
    return next && !(R.book?.shelf === "rajasthan" && next.extra) ? next : null;
  }

  function endCard() {
    const next = nextItem();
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
      el.dataset.gen = String(gen);
      el.append(...boxes);
      const pagePromises = boxes.map((box) => paint(box.querySelector("canvas"), Number(box.dataset.page), width, gen));
      const targetIndex = Math.max(0, pages.indexOf(R.page));
      const ready = Promise.all(pagePromises);
      const targetReady = pagePromises[targetIndex] || ready;
      entry = { key, pages, el, ready, targetReady };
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

  function resetSpreadStyle(el) {
    if (!el) return;
    el.classList.remove("nl-leaving", "is-dragging", "turn-next", "turn-prev", "leave-next", "leave-prev");
    el.style.transition = "";
    el.style.transform = "";
    el.style.transformOrigin = "";
    el.style.opacity = "";
    el.style.top = "";
    el.style.left = "";
  }

  async function buildSpread(direction = 0, { draggedEl = null } = {}) {
    scroller.hidden = true;
    if (R.observer) { R.observer.disconnect(); R.observer = null; }
    scroller.innerHTML = "";
    spread.hidden = false;
    const gen = R.renderSeq;
    const turnId = ++R.turnSeq;
    const pages = spreadPages();
    const entry = spreadFor(pages, gen);
    // While opening progressively, wait for the target page before swapping spreads and warming neighbours.
    await (R.opening
      ? Promise.race([entry.ready, entry.targetReady.then(() => new Promise((resolve) => setTimeout(resolve, 120)))])
      : Promise.race([entry.ready, new Promise((resolve) => setTimeout(resolve, 250))]));
    if (turnId !== R.turnSeq || gen !== R.renderSeq) return;
    const atEnd = pages[pages.length - 1] >= R.pages;
    const prevEl = direction ? spread.querySelector(".nl-spread-inner:not(.nl-leaving)") : null;
    const canKeepPrev = prevEl && prevEl !== entry.el && prevEl.dataset.gen === String(gen);
    const prevRect = canKeepPrev ? { top: prevEl.offsetTop, left: prevEl.offsetLeft } : null;
    spread.innerHTML = "";
    resetSpreadStyle(entry.el);
    spread.append(entry.el);
    if (canKeepPrev && prevRect) {
      prevEl.classList.remove("turn-next", "turn-prev", "leave-next", "leave-prev");
      prevEl.classList.add("nl-leaving");
      prevEl.style.top = `${prevRect.top}px`;
      prevEl.style.left = `${prevRect.left}px`;
      spread.append(prevEl);
      if (draggedEl === prevEl) {
        prevEl.style.transition = "transform 220ms cubic-bezier(.22, .68, .3, 1), opacity 220ms ease";
        prevEl.style.transformOrigin = direction > 0 ? "0% 50%" : "100% 50%";
        void prevEl.offsetWidth;
        prevEl.style.transform = `perspective(1400px) translate3d(${direction > 0 ? "-36%" : "36%"}, 0, 0) rotateY(${direction > 0 ? "-15deg" : "15deg"})`;
        prevEl.style.opacity = "0";
      } else {
        void prevEl.offsetWidth;
        prevEl.classList.add(direction > 0 ? "leave-next" : "leave-prev");
      }
      setTimeout(() => {
        if (prevEl.classList.contains("nl-leaving")) {
          resetSpreadStyle(prevEl);
          prevEl.remove();
        }
      }, 270);
    }
    if (atEnd) spread.append(endCard());
    if (direction) {
      void entry.el.offsetWidth;
      entry.el.classList.add(direction > 0 ? "turn-next" : "turn-prev");
    }
    flipButtons.forEach((button) => { button.hidden = Boolean(R.opening); });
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
    const box = canvas.parentElement;
    box?.classList.remove("is-error");
    let onFail = null;
    let task = null;
    const rangeFail = new Promise((_, reject) => {
      onFail = (err) => reject(err);
      R.rangeFailCallbacks.add(onFail);
    });
    try {
      const page = await Promise.race([R.doc.getPage(n), rangeFail]);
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
      task = page.render({ canvas, viewport });
      renderTasks.set(canvas, task);
      await Promise.race([task.promise, rangeFail]);
      box?.classList.add("is-painted");
    } catch (error) {
      if (task) task.cancel();
      if (seq === R.renderSeq && R.doc && error?.name !== "RenderingCancelledException") markPageFailed(box, n);
    } finally {
      R.rangeFailCallbacks.delete(onFail);
      if (task && renderTasks.get(canvas) === task) renderTasks.delete(canvas);
    }
  }

  function markPageFailed(box, n) {
    if (!box) return;
    box.classList.add("is-error");
    const label = box.querySelector(".nl-page-num");
    if (label) label.innerHTML = `<button class="nl-page-retry" type="button" data-nl-retry-page="${n}">Page ${n} could not load<span>Try again</span></button>`;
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

  function canTurn(delta) {
    if (!R.doc || R.mode !== "book") return false;
    const step = twoUp() ? 2 : 1;
    const current = spreadPages()[0];
    const next = current + delta * step;
    if (next >= 1 && next <= R.pages) return true;
    return delta > 0 && current + step > R.pages && Boolean(nextItem());
  }

  function turn(delta, opts) {
    if (!R.doc) return;
    if (R.mode === "scroll") {
      stage.scrollBy({ top: delta * stage.clientHeight * 0.9, behavior: "smooth" });
      return;
    }
    const step = twoUp() ? 2 : 1;
    const current = spreadPages()[0];
    const next = current + delta * step;
    if (next < 1 || next > R.pages) {
      if (delta > 0 && current + step > R.pages && nextItem()) loadChapter(R.index + 1);
      return;
    }
    R.page = next;
    savePage();
    buildSpread(delta, opts);
  }

  function prefetchNext() {
    const next = nextItem();
    if (!R.streamDone || !next || bytesCache.has(next.path) || navigator.connection?.saveData) return;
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
    const name = (R.book ? `${R.book.title} - ${classLabel(R.book.cls)} - ${item.label}` : item.label).replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
    const link = document.createElement("a");
    if (R.bytes) {
      link.href = URL.createObjectURL(new Blob([R.bytes], { type: "application/pdf" }));
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    } else {
      link.href = apiUrl(item.path);
    }
    link.download = `${name}.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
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

  let lastPointerType = "mouse";
  let suppressMouseClick = false;
  reader.addEventListener("click", (event) => {
    const retryPage = event.target.closest("[data-nl-retry-page]");
    if (retryPage) { loadChapter(R.index, { page: Number(retryPage.dataset.nlRetryPage) || R.page, fresh: true }); return; }
    if (event.target.closest("[data-nl-next-chapter]")) { loadChapter(R.index + 1); return; }
    if (event.target.closest("[data-nl-reader-done]")) { closeReader(); return; }
    if (event.target.closest("[data-nl-retry]")) { loadChapter(R.index, { fresh: true }); return; }
    if (suppressMouseClick) { suppressMouseClick = false; return; }
    // Desktop mouse clicks on left/right thirds turn pages; touch devices use finger slide instead.
    if (R.mode === "book" && R.doc && lastPointerType === "mouse" && event.target.closest(".nl-spread-inner")) {
      const x = event.clientX / stage.clientWidth;
      if (x < 0.33) turn(-1);
      else if (x > 0.67) turn(1);
    }
  });

  function renderDragTransform(el, dx, dir) {
    if (!el) return;
    const effDx = canTurn(dir) ? dx * 0.92 : dx * 0.25;
    const width = Math.max(240, el.offsetWidth || stage.clientWidth);
    const pct = Math.max(-1, Math.min(1, effDx / width));
    const deg = pct * 14;
    el.classList.add("is-dragging");
    el.style.transition = "none";
    el.style.transformOrigin = pct < 0 ? "0% 50%" : "100% 50%";
    el.style.transform = `perspective(1400px) translate3d(${effDx.toFixed(1)}px, 0, 0) rotateY(${deg.toFixed(2)}deg)`;
    el.style.opacity = String(Math.max(0.45, 1 - Math.abs(pct) * 0.42));
  }

  function applySwipeFrame() {
    swipeRaf = 0;
    if (!swipe || swipe.locked !== "horizontal" || !swipe.el) return;
    renderDragTransform(swipe.el, swipe.dx, swipe.dx < 0 ? 1 : -1);
  }

  function snapBackSwipe(el) {
    if (!el) return;
    el.style.transition = "transform 220ms cubic-bezier(.22, 1, .36, 1), opacity 220ms ease";
    el.style.transform = "";
    el.style.opacity = "";
    setTimeout(() => {
      if (el.isConnected && !el.classList.contains("nl-leaving")) resetSpreadStyle(el);
    }, 240);
  }

  stage.addEventListener("pointerdown", (event) => {
    lastPointerType = event.pointerType || "mouse";
    if (R.mode !== "book" || !R.doc || event.pointerType === "mouse" || R.zoom > 1.01) return;
    if (event.target.closest("button, a, select, input")) return;
    const el = spread.querySelector(".nl-spread-inner:not(.nl-leaving)");
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastT: Date.now(), dx: 0, vx: 0, locked: null, el };
  });

  stage.addEventListener("pointermove", (event) => {
    if (!swipe || event.pointerId !== swipe.id) return;
    const now = Date.now();
    const dt = Math.max(1, now - swipe.lastT);
    swipe.vx = (event.clientX - swipe.lastX) / dt;
    swipe.lastX = event.clientX;
    swipe.lastT = now;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe.dx = dx;
    if (!swipe.locked) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.15) { swipe = null; return; }
      swipe.locked = "horizontal";
      if (swipe.el) swipe.el.classList.remove("turn-next", "turn-prev");
      try { stage.setPointerCapture(event.pointerId); } catch (_) {}
    }
    if (!swipeRaf) swipeRaf = requestAnimationFrame(applySwipeFrame);
  });

  function endSwipe(event) {
    if (!swipe || event.pointerId !== swipe.id) return;
    const active = swipe;
    swipe = null;
    if (swipeRaf) { cancelAnimationFrame(swipeRaf); swipeRaf = 0; }
    try { if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId); } catch (_) {}
    if (active.locked !== "horizontal") return;
    suppressMouseClick = true;
    const dx = active.dx;
    const dir = dx < 0 ? 1 : -1;
    const width = Math.max(240, active.el?.offsetWidth || stage.clientWidth);
    const committed = event.type === "pointerup" && (Math.abs(dx) > Math.min(84, width * 0.2) || (Math.abs(dx) > 28 && Math.abs(active.vx) > 0.35)) && canTurn(dir);
    if (committed) {
      if (active.el && !active.el.style.transform) renderDragTransform(active.el, dx, dir);
      turn(dir, { draggedEl: active.el });
    } else {
      snapBackSwipe(active.el);
    }
  }

  stage.addEventListener("pointerup", endSwipe);
  stage.addEventListener("pointercancel", endSwipe);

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
    if ((book && ch && !book.offsite) || entry) {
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
